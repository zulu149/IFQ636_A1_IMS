import {
    Sidebar,
    SidebarItems,
    SidebarItemGroup,
    SidebarItem
} from 'flowbite-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';


const AppSidebar = () => {

    const location = useLocation();
    const { user } = useAuth();

    // reusable boolean statements for glowing active buttons
    const isInvoicesActive = (
        location.pathname === "/invoices" ||
        location.pathname.startsWith("/invoices/")) &&
        location.pathname !== "/invoices/new"

    const isCreateInvoiceActive = location.pathname === "/invoices/new"

    const isProfileActive = location.pathname === "/profile"

    return(
        <Sidebar>
            <SidebarItems>
                <SidebarItemGroup>

                    <SidebarItem 
                        as={Link}
                        to="/invoices"
                        
                        active={isInvoicesActive}
                        
                        className={`text-gray-900  
                            ${isInvoicesActive ?
                            'bg-gray-600':
                            'bg-transparent'}`}
                    >
                        Invoices
                    </SidebarItem>

                    {user && user.role === 'admin' && <SidebarItem 
                        as={Link}
                        to="/invoices/new"

                        active={isCreateInvoiceActive}
                        
                        className={`text-gray-900 
                            ${isCreateInvoiceActive ?
                            'bg-gray-600':
                            'bg-transparent'}`}
                    >
                        Create Invoice
                    </SidebarItem>}

                    <SidebarItem
                        as={Link}
                        to="/profile"

                        active={isProfileActive}
                        
                        className={`text-gray-900 
                            ${isProfileActive ?
                            'bg-gray-600':
                            'bg-transparent'}`}
                    >
                        Profile
                    </SidebarItem>

                    <SidebarItem>
                        Activity Log
                    </SidebarItem>

                </SidebarItemGroup>
            </SidebarItems>
        </Sidebar>
    )
};

export default AppSidebar;