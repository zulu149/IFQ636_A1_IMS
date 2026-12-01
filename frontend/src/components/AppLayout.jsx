import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import AppSidebar from './AppSidebar';
import { useState, useEffect } from 'react';
import { Drawer, DrawerHeader, DrawerItems, Button } from 'flowbite-react';

const AppLayout = () => {

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();

    // toggle button that uses a 'functional state update' to call previous state and toggle to !previous state on use
    // e.g., default state above is (false), so switch from false => true on use
    const toggleSidebar = () => {
        setIsSidebarOpen(previousState => !previousState);
    }

    // when location.pathname changes, the drawer will close if it is open
    // e.g., open drawer by clicking 'Menu', select one of the options, once navigated to the relevant page, the drawer closes to allow users to interact with the page
    useEffect(() => {
        setIsSidebarOpen(false)
    }, [location]);         // used 'location' without '.pathname' because .pathname only applied this effect when selecting a new page (i.e., same page selection does nothing)

    // this effect closes the drawer if its open and the screen is resized above the point where the 'Menu' option is available (i.e., window size 768px)
    useEffect(() => {
        const mediaQuery = window.matchMedia("(min-width: 768px)");     // check window size
        
        const handleViewportChange = (event) => {
            if (event.matches)                      // if event.matches is true, close drawer via setIsSidebarOpen
                setIsSidebarOpen(false);
        };

        mediaQuery.addEventListener("change", handleViewportChange);        // setup listener for changes (i.e., is mediaQuery object condition satisfied)

        return () => {
            mediaQuery.removeEventListener("change", handleViewportChange); // remove listener
        }

    }, []);

    return (
        <div className='flex flex-col min-h-screen'>
            
            <header>
                <Navbar />
            </header>

            <Button 
                className='block md:hidden'
                onClick={toggleSidebar}
                aria-expanded={isSidebarOpen}
                aria-controls='mobile-navigation'
            >
                Menu
            </Button>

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

                <aside className='hidden md:block w-64 shrink-0 bg-gray-100'>
                    <AppSidebar />
                </aside>

                <main className='flex-1 min-w-0'>
                    <Outlet />  
                </main>
            </div>
            
        </div>
    )
};

export default AppLayout;