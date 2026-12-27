# RC6 Plus 1 · evidence sufficiency

Starting object 9b3707546d90759868dfd5c0910dca733babd8dd verified against origin research/sl-rc6-p1, directly above RC5 6f787480b1444e8fff0fa200f7d3bd9e4c829ee2. Fresh synthetic development only. No Plus 2 artifacts accessed. No retrieval or authorization implementation.

1. node --test validate.test.mjs passed 5 tests. Supports exact keys, overlaps, Unicode and RC3 limits. No failures. Absolute source origin is an upstream requirement.

2. node --test *.test.mjs passed 11 tests. Detected and corrected a greedy asset capture swallowing a directional recipient during parser probes. Decimal comparison uses literal canonicalization to avoid floating point collisions. Next check multi-document dependencies.

3. node --test *.test.mjs passed 16 tests. Initial temporal cases exposed greedy actor capture of effective dates and auxiliary verbs. Switched to shortest matching actor. A branch fixture reused incompatible source coordinates and correctly failed validation. Assigned distinct amendment IDs, retained overlap check and reran.
