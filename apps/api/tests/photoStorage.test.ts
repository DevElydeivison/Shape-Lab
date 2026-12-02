import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {decodeJpegDataUrl,photoKey,isPrivatePhoto} from '../src/photoStorage.js';
test('rejeita payload não JPEG',()=>assert.throws(()=>decodeJpegDataUrl('data:image/png;base64,AAAA')));
test('rejeita arquivo com assinatura inválida',()=>assert.throws(()=>decodeJpegDataUrl('data:image/jpeg;base64,AAAA')));
test('rejeita caminho arbitrário',()=>assert.throws(()=>photoKey('private-file:../../secret')));
test('identifica marcador privado',()=>assert.equal(isPrivatePhoto('private-file:abc'),true));
