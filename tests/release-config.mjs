import {test} from "node:test";
import assert from "node:assert/strict";
import {releaseConfig} from "../scripts/release-config.mjs";

const fixture={RELEASE_TARGET:"staging",APP_ORIGIN:"https://stage.scopeledger.example.org",
  OIDC_ISSUER:"https://login.example.org/tenant",OIDC_CLIENT_ID:"fixture",
  D1_ID:"11111111-1111-4111-8111-111111111111",DOCUMENT_SCANNER_SERVICE:"stage-scanner",
  DOCUMENT_OCR_SERVICE:"stage-ocr",OIDC_CLIENT_SECRET:"do-not-serialize"};

test("profiles isolate resources and align jobs with web policies",()=>{
  const names=new Set();
  for(const name of ["local","test","staging","production"]){
    const {web,jobs}=releaseConfig(name,{},true);
    const hosted=["staging","production"].includes(name);
    assert.deepEqual(web.d1_databases,jobs.d1_databases);
    assert.deepEqual(web.r2_buckets,jobs.r2_buckets);
    for(const id of [web.name,jobs.name,web.d1_databases[0].database_id,web.r2_buckets[0].bucket_name]){
      assert(!names.has(id));names.add(id);
    }
    for(const worker of [web,jobs]){
      assert.equal(worker.workers_dev,false);
      assert.equal(worker.preview_urls,false);
      assert.equal(worker.vars.DOCUMENT_STORAGE,hosted?"r2":"d1");
      assert.equal(worker.vars.DOCUMENT_SCAN_REQUIRED,String(hosted));
      assert.equal(worker.services.some(s=>s.binding==="DOCUMENT_SCANNER"),hosted);
    }
    assert.equal(web.vars.AUTH_MODE,"oidc");
    assert.equal(web.vars.CLASSIFIER_OFFLINE,"true");
    assert.equal(jobs.vars.NOTICE_MODE,"preview");
    assert.equal(web.queues.producers.length,Number(hosted));
    assert.equal(jobs.queues.consumers.length,Number(hosted));
    if(hosted){
      const {queue,dead_letter_queue}=jobs.queues.consumers[0];
      assert.equal(queue,web.queues.producers[0].queue);
      assert.equal(dead_letter_queue,queue+"-dead");
    }
  }
});

test("configured release excludes secrets and rejects ambiguous destinations",()=>{
  const pair=releaseConfig("staging",fixture);
  assert(!JSON.stringify(pair).includes("do-not-serialize"));
  assert.deepEqual(pair.web.services,pair.jobs.services);
  assert.throws(()=>releaseConfig("production",fixture));
  for(const bad of [{APP_ORIGIN:"https://localhost"},{APP_ORIGIN:"https://stage.invalid"},
    {APP_ORIGIN:"https://scope.example.org:8443"},{OIDC_ISSUER:"http://identity.example.org"},
    {DOCUMENT_SCANNER_SERVICE:undefined},{D1_ID:"00000000-0000-4000-8000-000000000003"}]){
    assert.throws(()=>releaseConfig("staging",{...fixture,...bad}));
  }
});
