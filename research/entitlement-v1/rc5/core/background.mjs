import {parentPort,workerData} from 'node:worker_threads';
import {ingest} from '../../rc3/core/intake.mjs';
parentPort.postMessage(ingest(workerData));
