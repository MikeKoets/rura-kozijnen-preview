const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {join} = require('node:path');
const stable = vm.runInNewContext(fs.readFileSync(join(__dirname,'../raamherkenning.js'),'utf8')+'\nstableOpening');

// A convex wedge from a reflection on an angled portrait photo.
const wedge = [[.137,.142],[.954,.224],[.732,.434],[.163,.826]];
const frame = [[.136,.14],[.846,.212],[.84,.69],[.162,.78]];
for (const automatic of [true,false]) {
  assert(!stable(wedge,351,574,automatic));
  assert(stable(frame,351,574,automatic));
  assert(!stable([frame[0],frame[2],frame[1],frame[3]],351,574,automatic));
  assert(stable([[.1,.4],[.9,.4],[.9,.6],[.1,.6]],1600,900,automatic));
}
