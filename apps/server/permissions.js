export const validId=v=>/^\d{1,18}$/.test(String(v));
export const adminAccess="(c.owner_id=$2 OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.user_id=$2 AND m.role='admin'))";
export function delegatedAccess(permission){if(!['manage_categories','manage_details'].includes(permission))throw new Error('Unknown permission');return "(c.owner_id=$2 OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.user_id=$2 AND (m.role='admin' OR EXISTS(SELECT 1 FROM custom_roles r JOIN custom_role_members a ON a.role_id=r.id WHERE r.community_id=c.id AND a.user_id=m.user_id AND 'manage_categories'=ANY(r.permissions)))))".replace('manage_categories',permission)}
export const channelAccess="(c.owner_id IS NULL OR EXISTS(SELECT 1 FROM community_members m WHERE m.community_id=c.id AND m.user_id=$2))";
export const mutualBlockAccess="NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker=$2 AND blocked=$3) OR (blocker=$3 AND blocked=$2))";
