#!/usr/bin/env python3
"""Source-bound secure image tier and negative provenance controls."""
import copy
import importlib.util
import json
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('goujian_secure_deps', ROOT / 'core/qa/secure_deps.py')
secure = importlib.util.module_from_spec(spec)
spec.loader.exec_module(secure)


class SecureDepsTests(unittest.TestCase):
    def test_repository_requirement_is_secure_and_python311_gated(self):
        text = (ROOT / 'requirements-render.txt').read_text(encoding='utf-8')
        self.assertEqual(secure.validate_requirements_text(text), [])
        self.assertIn(secure.PILLOW_COMMIT, text)
        self.assertIn(secure.PILLOW_SHA256, text)
        self.assertIn('python_version >= "3.11"', text)

    def test_vulnerable_pillow_fallbacks_are_rejected(self):
        text = (ROOT / 'requirements-render.txt').read_text(encoding='utf-8')
        for version in ('11.3.0', '12.1.1', '13.0.0', '13.1.0.dev0'):
            self.assertTrue(secure.validate_requirements_text(f'Pillow=={version}\n'))
            self.assertTrue(secure.validate_requirements_text(text + f'\nPillow=={version}\n'))
        for modified in (text.replace(secure.PILLOW_SHA256,'0'*64),
                         text.replace(secure.PILLOW_COMMIT,'0'*40),
                         text.replace('3.11','3.10'),
                         text.replace(secure.BUILD_TOOLS[0][2],'0'*64),
                         text + '\nextra==1.0\n'):
            self.assertTrue(secure.validate_requirements_text(modified))

    def test_missing_secure_declaration_is_rejected(self):
        self.assertTrue(secure.validate_requirements_text('# nothing declared\n'))

    def test_exact_version_and_provenance_required(self):
        for version in ('12.9.9', '13.0.0', '13.0.0.post1', '13.1.0', '13.2.0'):
            self.assertFalse(secure.pillow_is_secure(version, True))
        self.assertFalse(secure.pillow_is_secure(secure.PILLOW_VERSION))
        self.assertTrue(secure.pillow_is_secure(secure.PILLOW_VERSION, True))

    def test_provenance_rejects_wrong_url_hash_and_nonarchive_installs(self):
        good = {'url':secure.PILLOW_URL,'archive_info':{'hashes':{'sha256':secure.PILLOW_SHA256}}}
        self.assertTrue(secure.source_provenance_matches(good))
        for changed in ({}, {'url':secure.PILLOW_URL},
                        {**good,'url':secure.PILLOW_URL+'0'}, {**good,'vcs_info':{}},
                        {**good,'dir_info':{}}, {**good,'subdirectory':'fake'},
                        {**good,'archive_info':{'hashes':{'sha256':'0'*64}}},
                        {**good,'archive_info':{'hashes':{'sha256':secure.PILLOW_SHA256},'hash':'sha256='+'0'*64}}):
            self.assertFalse(secure.source_provenance_matches(changed))

    def test_observed_import_and_native_features_must_match(self):
        dist = mock.Mock()
        dist.version = secure.PILLOW_VERSION
        dist.read_text.return_value = json.dumps({
            'url': secure.PILLOW_URL,
            'archive_info': {'hashes': {'sha256': secure.PILLOW_SHA256}},
        })
        dist.locate_file.return_value = '/expected/PIL/__init__.py'
        spec = mock.Mock()
        spec.origin = '/other/PIL/__init__.py'
        with mock.patch.object(secure.importlib.metadata, 'distribution', return_value=dist), \
                mock.patch.object(secure.importlib.util, 'find_spec', return_value=spec):
            self.assertIn('imported implementation', secure.pillow_version()[1])
            spec.origin = dist.locate_file.return_value
            fake_pil = mock.Mock()
            fake_pil.features.check.side_effect = lambda name: name != 'raqm'
            with mock.patch.dict(secure.sys.modules, {'PIL': fake_pil}):
                self.assertIn('raqm', secure.pillow_version()[1])
                fake_pil.features.check.side_effect = None
                fake_pil.features.check.return_value = True
                self.assertEqual(secure.pillow_version(), (secure.PILLOW_VERSION, None))

    def test_secure_tier_requires_python311_and_verified_source(self):
        self.assertEqual(secure.secure_image_status(python=(3,11,9),pillow=secure.PILLOW_VERSION,provenance=True)['status'],'AVAILABLE')
        self.assertEqual(secure.secure_image_status(python=(3,14,0),pillow='13.0.0',provenance=True)['status'],'INSECURE')
        self.assertEqual(secure.secure_image_status(python=(3,14,0),pillow=secure.PILLOW_VERSION)['status'],'INSECURE')
        self.assertEqual(secure.secure_image_status(python=(3,10,14),pillow=secure.PILLOW_VERSION,provenance=True)['status'],'UNAVAILABLE')
        self.assertEqual(secure.secure_image_status(python=(3,11,9),pillow=None)['status'],'UNAVAILABLE')

    def test_require_secure_image_stack_raises_without_silent_fallback(self):
        for version,error in (('13.0.0',None),(secure.PILLOW_VERSION,'unproven')):
            with mock.patch.object(secure,'python_version',return_value=(3,14,0)), mock.patch.object(secure,'pillow_version',return_value=(version,error)):
                with self.assertRaises(secure.SecureDependencyError):
                    secure.require_secure_image_stack()
        with mock.patch.object(secure,'python_version',return_value=(3,11,9)), mock.patch.object(secure,'pillow_version',return_value=(secure.PILLOW_VERSION,None)):
            self.assertEqual(secure.require_secure_image_stack()['status'],'AVAILABLE')


if __name__ == '__main__':
    unittest.main()
