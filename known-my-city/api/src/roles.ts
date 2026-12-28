// Shared by the API (enforcement) and the admin dashboard (what to show).
export type Role = 'user'|'super_admin'|'city_admin'|'news_editor'|'content_moderator'|'business_manager';
export const STAFF: Role[] = ['super_admin','city_admin','news_editor','content_moderator','business_manager'];

export interface Resource {
  table: string; city: boolean; roles: Role[]; columns: string[]; json?: string[];
  /** Only a Super Admin may set these. */ locked?: string[];
  create?: boolean; remove?: boolean; key?: string;
}
const S: Role = 'super_admin', C: Role = 'city_admin', N: Role = 'news_editor', M: Role = 'content_moderator', B: Role = 'business_manager';
export const RESOURCES: Record<string, Resource> = {
  news:          { table:'news', city:true, roles:[S,C,N], create:true, remove:true, json:['title','summary'],
                   columns:['category','title','summary','lang','publisher','url','image_url','art','published_at','status','sensitive','top'] },
  news_sources:  { table:'news_sources', city:true, roles:[S,C,N], create:true, remove:true,
                   columns:['name','feed_url','homepage','lang','permission','permission_note','images_licensed','enabled'] },
  shorts:        { table:'shorts', city:true, roles:[S,C,M], remove:true, columns:['title','description','place','lang','topic','official_news','status'] },
  comments:      { table:'comments', city:true, roles:[S,C,M], remove:true, columns:['status'] },
  reviews:       { table:'reviews', city:true, roles:[S,C,M,B], remove:true, columns:['status'] },
  reports:       { table:'reports', city:true, roles:[S,C,M], columns:['status'] },
  users:         { table:'users', city:true, roles:[S,C,M], columns:['status','verified_creator','official_news','role','admin_city_id'], locked:['role','admin_city_id'] },
  businesses:    { table:'businesses', city:true, roles:[S,C,B], create:true, remove:true, json:['description','hours','products','offers','photos'],
                   columns:['category','name','description','address','phone','whatsapp','hours','products','offers','photos','art','verified','source','source_url','status','lat','lng'] },
  claims:        { table:'claims', city:true, roles:[S,C,B], columns:['status'] },
  events:        { table:'events', city:true, roles:[S,C,B,N], create:true, remove:true, json:['title','description'],
                   columns:['category','title','description','venue','starts_at','ends_at','price','url','art','status'] },
  jobs:          { table:'jobs', city:true, roles:[S,C,B], create:true, remove:true,
                   columns:['title','company','about_company','description','job_type','salary','area','contact','apply_url','closes_at','status'] },
  promotions:    { table:'promotions', city:true, roles:[S,C,B], create:true, remove:true,
                   columns:['placement','target_type','target_id','advertiser','headline','body','art','starts_on','ends_on','budget_inr','status'] },
  subscriptions: { table:'subscriptions', city:true, roles:[S,C,B], create:true, columns:['business_id','plan_id','starts_on','ends_on','status','payment_ref'] },
  plans:         { table:'plans', city:false, roles:[S], create:true, json:['perks'], columns:['name','price_inr','months','perks','active'] },
  notifications: { table:'notifications', city:true, roles:[S,C,N], create:true, remove:true, columns:['title','body','link'] },
  categories:    { table:'categories', city:false, roles:[S], create:true, json:['name'], columns:['id','kind','name','sensitive','sort'] },
  cities:        { table:'cities', city:false, roles:[S], create:true, json:['name'], columns:['id','name','state','match_terms','enabled','live','sort','lat','lng'] },
  languages:     { table:'languages', city:false, roles:[S], create:true, columns:['id','name','enabled'] },
};
export const can = (role: Role, resource: string) => !!RESOURCES[resource]?.roles.includes(role);
