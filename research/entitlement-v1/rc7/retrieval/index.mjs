import {pipeline,bindScope} from './pipeline.mjs'
import {inspect} from './inspection.mjs'

export const {trace,retrieve}=pipeline(inspect)
export const workspace=options=>bindScope(options,inspect)
