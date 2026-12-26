import {detailed} from '../../rc4/assurance/index.mjs';
import {retrieve} from '../retrieval/index.mjs';
import {shutdown} from '../retrieval/embeddings.mjs';
const result=detailed(retrieve);
console.log(JSON.stringify(result));
shutdown();
