import {PortalAuth} from '@/components/portal/auth';
import {portalDemo} from '@/lib/portal/server';
export const metadata={title:'Reset password | A1Z Tint'};
export default function Page(){return <PortalAuth mode="reset" demo={portalDemo()}/>;}
