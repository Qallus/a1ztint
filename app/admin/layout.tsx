import type {Metadata} from 'next';
import '@/components/operations/operations.css';
import '@/components/admin/dashboard.css';
import '@/components/operations/contacts.css';
export const metadata:Metadata={title:{default:'A1Z Tint Operations',template:'%s · A1Z Tint'},robots:{index:false,follow:false},alternates:{canonical:null}};
export default function AdminLayout({children}:{children:React.ReactNode}){return children;}
