import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

const AppLayout = () => {

    return (
        <div className='flex flex-col min-h-screen'>
            
            <header>
                <Navbar />
            </header>

            <div className='flex flex-row flex-1'>
                <aside className='w-64 shrink-0 bg-gray-100'>

                </aside>
                <main className='flex-1 min-w-0'>
                    <Outlet />  
                </main>
            </div>
            
        </div>
    )
};

export default AppLayout;