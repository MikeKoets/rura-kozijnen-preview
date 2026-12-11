import io
import json
import os
import runpy
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

import gevel_ai

preview = runpy.run_path('preview-server.py')
image = 'data:image/jpeg;base64,/9j/AA=='


class EditTest(unittest.TestCase):
    def setUp(self):
        self.payload = dict(consent=True, model=487, color='Wit glad',
                            target=[.35,.72], photo=image, reference=image)
        self.handler = Mock()
        self.handler.headers.get_content_type.return_value = 'application/json'
        self.handler.wfile = io.BytesIO()

    def send(self):
        body = json.dumps(self.payload).encode()
        self.handler.rfile = io.BytesIO(body)
        gevel_ai.edit(self.handler, len(body), preview['DATA'], preview['PRODUCTS'])

    @patch.dict(os.environ, OPENAI_API_KEY='')
    @patch('gevel_ai.urlopen')
    def test_missing_key(self, api):
        self.send()
        api.assert_not_called()
        self.assertEqual(self.handler.send_quote.call_args.args[1], 503)

    @patch.dict(os.environ, OPENAI_API_KEY='test')
    @patch('gevel_ai.urlopen')
    def test_invalid_requests(self, api):
        for key, value in [('color','unknown'),('consent',False),('target',[1.5,0]),
                           ('photo','https://invalid.example'),('model',-1)]:
            with patch.dict(self.payload, {key:value}):
                self.send()
                self.assertEqual(self.handler.send_quote.call_args.args[1], 400)
        with gevel_ai.busy:
            self.send()
            self.assertEqual(self.handler.send_quote.call_args.args[1], 429)
        api.assert_not_called()

    @patch.dict(os.environ, OPENAI_API_KEY='test')
    @patch('gevel_ai.urlopen')
    def test_error_then_success(self, api):
        api.side_effect = [HTTPError('mock',401,'private',{},None),
                           io.BytesIO(b'{"data":[{"b64_json":"/9j/AA=="}]}')]
        self.send()
        self.assertEqual(self.handler.send_quote.call_args.args[1], 502)
        self.assertNotIn('private', str(self.handler.send_quote.call_args))
        self.send()
        request = api.call_args.args[0]
        self.assertEqual(request.get_header('Authorization'), 'Bearer test')
        self.assertIn('Vast kozijn',json.loads(request.data)['prompt'])
        self.assertEqual(self.handler.wfile.getvalue(), b'\xff\xd8\xff\x00')


class LimitTest(unittest.TestCase):
    def test_sliding_day(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        with TemporaryDirectory() as folder:
            log = Path(folder) / "times.json"
            with patch('gevel_ai.time.time',return_value=100000):
                for _ in range(10):
                    self.assertTrue(gevel_ai.reserve(log))
                self.assertFalse(gevel_ai.reserve(log))
            with patch('gevel_ai.time.time',return_value=186401):
                self.assertTrue(gevel_ai.reserve(log))


class OpeningTest(unittest.TestCase):
    def test_multiple_openings(self):
        data = dict(model=487, color='Wit glad', consent=True, photo=image,
                    reference=image, targets=[[.1,.2],[.6,.5]])
        args = (preview['DATA'], preview['PRODUCTS'])
        prompt = gevel_ai.prepare(data, *args)['prompt']
        self.assertIn('2 distinct openings', prompt)
        self.assertIn('60.0% from left', prompt)
        for points in ([], [[0,2]], [[.1,.1]] * 7, [['abc',.1]]):
            with self.assertRaises(ValueError):
                gevel_ai.prepare(dict(data, targets=points), *args)
