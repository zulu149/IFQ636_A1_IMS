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

    const isActivityActive = location.pathname === "/activity-log";

    const isUsersActive = location.pathname.startsWith("/users")


    return(
        <Sidebar>
            <SidebarItems>
                <SidebarItemGroup>

                    <SidebarItem 
                        as={Link}
                        to="/invoices"
                        
                        active={isInvoicesActive}
                    >
                        Invoices
                    </SidebarItem>

                    {user && user.role === 'admin' && <SidebarItem 
                        as={Link}
                        to="/invoices/new"

                        active={isCreateInvoiceActive}
                    >
                        Create Invoice
                    </SidebarItem>}

                    {user && user.role === 'admin' && <SidebarItem
                        as={Link}
                        to="/users"

                        active={isUsersActive}
                    >
                        Users
                    </SidebarItem>}

                    <SidebarItem
                        as={Link}
                        to="/profile"

                        active={isProfileActive}
                    >
                        Profile
                    </SidebarItem>


                    {user && user.role === 'admin' && (
                        <SidebarItem
                            as={Link}
                            to="/activity-log"
                            active={isActivityActive}
                        >
                            Activity Log
                        </SidebarItem>
                    )}

                </SidebarItemGroup>
            </SidebarItems>
        </Sidebar>
    )
};

export default AppSidebar;