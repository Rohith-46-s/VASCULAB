import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()});
const payload={question:'Explain the Poiseuille equation and current flow',context:{volume:null,mask:null,flow:{radiusM:.004,lengthM:.08,viscosityPaS:.0035,pressureDifferencePa:1000,flowM3S:.000359},disclaimer:'Educational only'}};
describe('assistant route security and fallback',()=>{
 it('uses local deterministic mode when the NVIDIA key is absent',async()=>{vi.stubEnv('NVIDIA_API_KEY','');const response=await POST(new Request('http://localhost/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}));const data=await response.json();expect(response.status).toBe(200);expect(data.mode).toBe('mock');expect(data.answer).toContain('deterministic calculation')});
 it('rejects malformed request objects before provider access',async()=>{vi.stubEnv('NVIDIA_API_KEY','');const response=await POST(new Request('http://localhost/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:'',context:{}})}));expect(response.status).toBe(400)});
 it('distinguishes an invalid server credential and keeps the local explanation',async()=>{vi.stubEnv('NVIDIA_API_KEY','test-secret');vi.stubGlobal('fetch',vi.fn(async()=>new Response('rejected',{status:401})));const response=await POST(new Request('http://localhost/api/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}));const data=await response.json();expect(data.error).toContain('active key in the server environment');expect(data.answer).toContain('deterministic calculation');expect(JSON.stringify(data)).not.toContain('test-secret')});
});
