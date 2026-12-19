import test from 'node:test';
import assert from 'node:assert/strict';
import {validId,delegatedAccess,channelAccess,mutualBlockAccess} from '../apps/server/permissions.js';
test('valid identifiers',()=>{for(const v of ['1','123456789012345678'])assert.equal(validId(v),true);for(const v of ['',null,'-1','1 OR 1=1','1234567890123456789'])assert.equal(validId(v),false)});
test('permission allowlist',()=>{assert.throws(()=>delegatedAccess('admin'));assert.match(delegatedAccess('manage_details'),/manage_details/);assert.match(delegatedAccess('manage_categories'),/manage_categories/)});
test('scope predicates',()=>{assert.match(channelAccess,/m.community_id=c.id/);assert.match(mutualBlockAccess,/blocker=\$3 AND blocked=\$2/);assert.match(delegatedAccess('manage_details'),/r.community_id=c.id/)});
