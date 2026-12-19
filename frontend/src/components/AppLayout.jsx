import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import AppSidebar from './AppSidebar';
import { useState, useEffect } from 'react';
import { Drawer, DrawerHeader, DrawerItems } from 'flowbite-react';

const AppLayout = () => {

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();

    const toggleSidebar = () => {
        setIsSidebarOpen(previousState => !previousState);
    }

    useEffect(() => {
        setIsSidebarOpen(false)
    }, [location]);

    useEffect(() => {
        const mediaQuery = window.matchMedia("(min-width: 768px)");
        
        const handleViewportChange = (event) => {
            if (event.matches)
                setIsSidebarOpen(false);
        };

        mediaQuery.addEventListener("change", handleViewportChange);

        return () => {
            mediaQuery.removeEventListener("change", handleViewportChange);
        }

    }, []);

    return (
        <div className='flex flex-col min-h-screen bg-background'>
            
            <header>
                <Navbar toggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
            </header>

            <div className='flex flex-row flex-1'>
                <Drawer
                    open={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    position='left'
                    id='mobile-navigation'
                >
                    <DrawerHeader title='Navigation' />

                    <DrawerItems>
                        <AppSidebar />
                    </DrawerItems>

                </Drawer>

                <aside className='hidden md:block w-64 shrink-0 bg-surface'>
                    <AppSidebar />
                </aside>

                <main className='bg-background flex-1 min-w-0'>
                    <Outlet />  
                </main>
            </div>
            
        </div>
    )
};

export default AppLayout;