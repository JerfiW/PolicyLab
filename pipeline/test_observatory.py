import gzip, json, unittest
from .observatory import OUT, number, add, sha, delta, fetch
from urllib.error import HTTPError


class Check(unittest.TestCase):
    def test_blocks(self):
        m=json.loads((OUT/"manifest.json").read_bytes())
        for s in m["series"]:
            blob=(OUT/s["path"]).read_bytes()
            self.assertEqual(sha(blob),s["sha256"])
            data=gzip.decompress(blob)
            self.assertEqual(sha(data),s["decoded"])
            p=json.loads(data)
            self.assertEqual(len(data),s["size"])
            self.assertEqual(set(p["rows"]),set(m["areas"]))
            self.assertEqual(s["coverage"],[sum(x is not None for x in vs) for vs in zip(*p["rows"].values())])
            if s["id"]=="SP.POP.TOTL":
                self.assertEqual(p["rows"]["IND"][60],1402617695)
                self.assertEqual(p["rows"]["WLD"][0],3021512598)
                self.assertEqual(p["rows"]["BRA"][-1 if m["years"][-1]==2025 else 65],212812405)

    def test_missing(self):
        self.assertIsNone(number(""))
        self.assertEqual(number("0"),0)
        for x in ("nan","-3","1.4","inf"):
            with self.assertRaises(ValueError):
                number(x,True)
        with self.assertRaises(ValueError):
            add({"BRA":[]},"BRA",[])

    def test_revision(self):
        self.assertEqual(delta({"a":[None,2,0]},{"a":[2,3,None]}),dict(added=1,changed=1,removed=1))

    def test_wait(self):
        waits=[]
        def error(*a,**kw):
            raise HTTPError("test",429,"slow",{"Retry-After":"6"},None)
        with self.assertRaises(HTTPError):
            fetch("test",error,waits.append)
        self.assertEqual(waits,[6,6,6])

    def test_governance_and_trade(self):
        m=json.loads((OUT/"manifest.json").read_bytes())
        def block(i):
            s=next(v for v in m["series"] if v["id"]==i)
            return json.loads(gzip.decompress((OUT/s["path"]).read_bytes()))
        ge=block("GE.EST")
        self.assertAlmostEqual(ge["rows"]["BRA"][63],-0.2500394)
        self.assertAlmostEqual(ge["rows"]["IND"][40],-0.5612684)
        self.assertIn("SE 0.2225028",ge["notes"]["BRA:2023"])
        self.assertIn("0.1148652",ge["notes"]["BRA:2023"])
        self.assertFalse(any(ge["rows"]["WLD"]))
        self.assertAlmostEqual(block("NEXUS.marketHhi")["rows"]["USA"][64],.061939470301625)
        self.assertIn("Provisional",block("NEXUS.supplierHhi")["notes"]["*:2024"])

    def test_failed_update_protects_manifest(self):
        from unittest.mock import patch
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from .observatory import build
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/"manifest.json"
            path.write_bytes(b"prior release")
            with patch("pipeline.observatory.archive",side_effect=OSError("offline")):
                with self.assertRaises(OSError):
                    build(path.parent,True)
            self.assertEqual(path.read_bytes(),b"prior release")

    def test_corrupt_replay_and_existing_blocks(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        from .observatory import partition
        with TemporaryDirectory() as tmp:
            out=Path(tmp)
            part=partition(out,{"demo":1})
            self.assertEqual(part,partition(out,{"demo":1}))
            (out/part["path"]).write_bytes(b"damaged")
            with self.assertRaises(ValueError):
                partition(out,{"demo":1})

    def test_metadata_gates(self):
        from .observatory import metadata
        r={"Series Code":"TEST","Periodicity":"Annual","License Type":"Restricted"}
        with self.assertRaises(ValueError):
            metadata(r,"Test","people")
        r.update({"License Type":"CC BY-4.0","Periodicity":"Monthly"})
        with self.assertRaises(ValueError):
            metadata(r,"Test","people")
