import {LayoutDashboard,CalendarCheck,Users,UserRound,TrendingUp,ClipboardList,BriefcaseBusiness,IdCard,FileText,Tag,BookOpen,Bot,MapPin,NotebookPen,ScanSearch,UsersRound,type LucideIcon} from 'lucide-react';
// Items with children render as an expandable group: the label opens the parent page, the chevron shows sub-pages.
// `soon` marks a planned page that has no route yet; it is shown but not linked.
export type DashboardNavItem={label:string;href:string;icon:LucideIcon;children?:DashboardNavItem[];soon?:boolean};
// A1Z Tint menu. Screens that are not built for A1Z yet are left out of the menu but not deleted (see HIDDEN_SCREENS).
export const dashboardNavigation:{label:string;items:DashboardNavItem[]}[]=[
 {label:'Main',items:[
  {label:'Dashboard',href:'/admin',icon:LayoutDashboard},
  {label:'Contacts',href:'/admin/contacts',icon:Users},
  {label:'Pipeline',href:'/admin/pipeline',icon:TrendingUp,children:[
   {label:'Leads',href:'/admin/leads',icon:UserRound},{label:'Jobs',href:'/admin/jobs',icon:BriefcaseBusiness},{label:'Daily Logs',href:'/admin/jobs/logs',icon:NotebookPen},{label:'Lead Finder',href:'/admin/lead-finder',icon:ScanSearch},
  ]},
  {label:'Bookings',href:'/admin/bookings',icon:CalendarCheck},
  {label:'Form Submissions',href:'/admin/contact-submissions',icon:FileText},
  {label:'Portals',href:'/admin/portals',icon:Users},
  {label:'Workspace',href:'/admin/workspace',icon:FileText,children:[
   {label:'Plans',href:'/admin/plans',icon:ClipboardList},
  ]},
 ]},
 {label:'Marketing',items:[
  {label:'Blog Posts',href:'/admin/blog',icon:BookOpen},
  {label:'Business Cards',href:'/admin/business-cards',icon:IdCard},
  {label:'Google Business',href:'/admin/google-business',icon:MapPin},
  {label:'Coupons',href:'/admin/coupons',icon:Tag},
  {label:'Team',href:'/admin/team',icon:UsersRound},
 ]},
 {label:'System',items:[{label:'Agents',href:'/admin/agent',icon:Bot},{label:'Profile',href:'/admin/profile',icon:UserRound}]},
];
// Hidden from the menu until built or checked for A1Z. The pages still exist (staff login required); nothing was deleted.
export const HIDDEN_SCREENS:{label:string;href:string;reason:string}[]=[
 {label:'Analytics',href:'/admin/analytics',reason:'Not built for A1Z'},
 {label:'Customers',href:'/admin/customers',reason:'Read-only in demo; not connected to the database'},
 {label:'Users',href:'/admin/users',reason:'Read-only in demo; not connected to the database'},
 {label:'Designers',href:'/admin/designers',reason:'Not used by a tint shop'},
 {label:'Installers',href:'/admin/installers',reason:'Not built for A1Z'},
 {label:'Partners',href:'/admin/partners',reason:'Not used by a tint shop'},
 {label:'Orders',href:'/admin/orders',reason:'No working backend'},
 {label:'Production',href:'/admin/production',reason:'Not built for A1Z'},
 {label:'Projects',href:'/admin/production-schedule',reason:'Not built for A1Z'},
 {label:'Payments',href:'/admin/payments',reason:'No working backend'},
 {label:'Communications',href:'/admin/communications',reason:'Not connected to the database'},
 {label:'Messages',href:'/admin/messages',reason:'Not connected to the database'},
 {label:'Products',href:'/admin/products',reason:'No working backend'},
 {label:'Shipping',href:'/admin/shipments',reason:'No working backend'},
 {label:'Wall Studio',href:'/admin/wall-studio',reason:'A1Z Tint feature'},
 {label:'Artwork',href:'/admin/artwork',reason:'Not used by a tint shop'},
 {label:'Marketing',href:'/admin/marketing',reason:'Not connected to the database'},
 {label:'Content',href:'/admin/content',reason:'Partly works; top-bar notices do not show on the A1Z site'},
 {label:'Settings',href:'/admin/settings',reason:'Not connected to the database'},
 {label:'Job Map',href:'/admin/jobs/map',reason:'Not built for A1Z'},
];
