import unittest
from io import BytesIO
from unittest.mock import Mock
from urllib.error import HTTPError
from pipeline.acquire import CR, get_json, doi, normalize, merge, jobs


class RetrievalTests(unittest.TestCase):
    def test_retry_after(self):
        client = Mock(side_effect=[HTTPError(CR, 429, "limit", {"Retry-After":"3"}, None),
                                   BytesIO(b'{"ok":1}')])
        wait = Mock()
        self.assertEqual(get_json(CR, client, wait), {"ok":1})
        wait.assert_called_once_with(3)

    def test_long_rate_limit_stops(self):
        client = Mock(side_effect=HTTPError(CR, 429, "limit", {"Retry-After":"500"}, None))
        with self.assertRaises(RuntimeError):
            get_json(CR, client, Mock())
        self.assertEqual(client.call_count, 1)

    def test_failed_service_and_permanent_error(self):
        for code, count in [(500,4),(403,1)]:
            client = Mock(side_effect=HTTPError(CR,code,"error",{},None))
            with self.assertRaises(HTTPError):
                get_json(CR,client,Mock())
            self.assertEqual(client.call_count,count)

    def test_corrupt_response(self):
        client = Mock(side_effect=[BytesIO(b'bad'),BytesIO(b'[]')])
        self.assertEqual(get_json(CR,client,Mock()),[])

    def test_doi_and_duplicates(self):
        self.assertEqual(doi(' https://DOI.ORG/10.1234/ABC '),'10.1234/abc')
        self.assertEqual(doi('invalid'), '')
        rows = {}
        p = dict(doi='10.1234/abc',provenance=['sample'],access='Unknown')
        self.assertFalse(merge(rows,p))
        self.assertTrue(merge(rows,dict(p,provenance=['sample2'],access='Open')))
        self.assertEqual(len(rows),1)
        self.assertEqual(p['provenance'],['sample','sample2'])
        self.assertEqual(p['access'],'Open')

    def test_crossref_allowlist(self):
        data = {'DOI':'10.1234/fixture','title':['Sample <b>fixture</b>'],'author':[{'family':'Test'}],
                'published':{'date-parts':[[2020]]},'type':'report','abstract':'do not copy','references':[]}
        def convert(x):
            return normalize('Crossref',x,'fixture','2026-12-27T00:00:00Z',CR)
        out = convert(data)
        self.assertEqual(out['title'],'Sample fixture')
        self.assertNotIn('abstract',out)
        self.assertNotIn('references',out)
        for malformed in [None,{},dict(data,DOI=''),dict(data,author=[]),dict(data,published={})]:
            with self.assertRaises(ValueError):
                convert(malformed)

    def test_source_ids(self):
        oa = dict(id='https://openalex.org/W1234',doi='10.1234/fixture',title='Fixture study',
                  publication_year=2020,type='article',authorships=[{'author':{'display_name':'Test'}}])
        dc = {'attributes':{'doi':'10.1234/fixture','titles':[{'title':'Fixture record'}],
              'publicationYear':2020,'creators':[{'name':'Test'}],'publisher':'Sample','types':{'resourceTypeGeneral':'Text'}}}
        a = normalize('OpenAlex',oa,'fixture','2026-12-27T00:00:00Z','query')
        b = normalize('DataCite',dc,'fixture','2026-12-27T00:00:00Z','query')
        self.assertEqual(a['id'],b['id'])
        self.assertEqual(a['external'],oa['id'])
        with self.assertRaises(ValueError):
            normalize('OpenAlex',dict(oa,id=None),'fixture','time','query')

    def test_urls_are_bounded_and_public(self):
        work=list(jobs([['Fixture','public policy',[]]],10,['Crossref','OpenAlex','DataCite']))
        self.assertEqual(len(work),3)
        for _,_,url,_ in work:
            self.assertTrue(url.startswith('https://api.'))
            self.assertNotIn('api_key',url)
