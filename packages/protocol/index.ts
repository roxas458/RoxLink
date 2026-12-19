export type User={id:string;username:string};
export type Channel={category_id?:string|null;id:string;name:string;community:string;community_id:string};
export type Community={description?:string;id:string;name:string;owner_id:string|null};
export type Reaction={emoji:string;count:number;mine:boolean};
export type Member={role?:string;id:string;username:string;display_name:string|null;avatar_color:string};
export type Message={id:string;username:string;body:string;created_at:string;channelId?:string;reply_to?:string;edited_at?:string;pinned_at?:string;attachments?:{id:string;filename:string;mime:string}[]};
