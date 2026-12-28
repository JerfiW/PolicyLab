"""Offline contract checks for the public release."""
import unittest
import gzip
import hashlib
import json
from unittest.mock import patch
from pipeline.release import queries, snapshot, accept, read, OUT, CONFIG, ROOT

from pipeline.acquire import public_authors

class Release(unittest.TestCase):
    def test_public_author_fields(self):
        sample = "A. Example, Dept (name+test" + "@example.org); Second Author"
        result = public_authors(sample)
        self.assertEqual(result, "A. Example, Dept ([contact omitted]); Second Author")
        self.assertEqual(public_authors(result), result)
        self.assertEqual(public_authors("Data @ Work"), "Data @ Work")

    def setUp(self):
        self.cfg=read(CONFIG)
        self.release=read(OUT/'release.json')

    def test_single_slot(self):
        from pipeline.acquire import serial_request
        from pathlib import Path
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as folder:
            with serial_request(Path(folder)):
                with self.assertRaises(RuntimeError):
                    with serial_request(Path(folder)):
                        self.fail("Second request must wait")

    def test_pages(self):
        jobs=list(queries(self.cfg))
        self.assertEqual(len(jobs),100)
        self.assertEqual(len({q[-1] for q in jobs}),100)
        self.assertTrue(all('offset=' in q[-1] and 'select=' in q[-1] for q in jobs))
        self.assertRaises(ValueError,list,queries(dict(self.cfg,pages=501)))

    def test_scope(self):
        row=dict(title="Rental housing vouchers and access",year=2019,format="journal-article")
        self.assertTrue(accept(row,'housing vouchers'))
        for mod in [dict(title='Different topic'),dict(year=2030),dict(title='Retraction: housing vouchers'),dict(format='book')]:
            self.assertFalse(accept(dict(row,**mod),'housing vouchers'))

    def test_integrity(self):
        ids={p["doi"] for p in read(OUT/"publications.json")+read(ROOT/'src/evidence/anchors.json')}
        for f in self.release['files']:
            raw=(OUT/f['path']).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(),f['sha256'])
            decoded=gzip.decompress(raw)
            self.assertEqual(hashlib.sha256(decoded).hexdigest(),f['decodedHash'])
            data=json.loads(decoded)
            self.assertEqual(len(data),f['records'])
            for row in data:
                self.assertNotIn(row['doi'],ids)
                ids.add(row['doi'])
                self.assertNotIn('abstract',row)
                self.assertEqual(row['authors'],public_authors(row['authors']))
                self.assertEqual(row['topic'],f['domain'])
        self.assertEqual(len(ids)+1,self.release['base']+self.release['records'])

    def test_ledger(self):
        ledger=self.release["requests"]
        for x in ledger:
            self.assertEqual(sum(x[k] for k in ('skipped','outside','duplicates','added')),x['returned'])
        self.assertEqual(sum(x['added'] for x in ledger)+self.release['retained'],self.release['records'])
        self.assertEqual([x['url'] for x in ledger],[j[-1] for j in queries(self.cfg)])

    @patch('pipeline.release.cached')
    def test_replay_and_failure(self,fetch):
        item=dict(DOI='10.1234/TEST',title=['Housing vouchers'],author=[dict(family="Fixture")],published={'date-parts':[[2000]]},type="journal-article")
        fetch.return_value={"time":"2025-01-02T00:00:00Z","data":{"message":{"total-results":2,"items":[{},item]}}}
        rows,logs={},[]
        cfg=dict(self.cfg,domains=[["Housing","housing vouchers"]])
        snapshot(rows,cfg,set(),logs)
        self.assertEqual(len(rows),1)
        self.assertEqual(logs[1]['duplicates'],1)
        self.assertEqual(len(rows['10.1234/test']['provenance']),2)
        prior=(OUT/'release.json').read_bytes()
        fetch.side_effect=FileNotFoundError("missing page")
        self.assertRaises(FileNotFoundError,snapshot,rows,cfg,set(),[])
        self.assertEqual((OUT/'release.json').read_bytes(),prior)
