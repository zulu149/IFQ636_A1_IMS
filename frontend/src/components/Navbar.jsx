import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, DarkThemeToggle } from 'flowbite-react';
import { HiMenu } from 'react-icons/hi';

const Navbar = ({ toggleSidebar, isSidebarOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-surface text-foreground p-4 flex justify-between items-center">
      <div className='flex items-center gap-3'>

        {user && <Button 
          className='block md:hidden'
          onClick={toggleSidebar}
          aria-expanded={isSidebarOpen}
          aria-controls='mobile-navigation'
          aria-label="Toggle navigation"
          color="alternative"
        >
          <HiMenu className='h-6 w-6' />
        </Button>}

        <Link to="/" className="text-2xl font-bold">Invoice Manager</Link>  
      </div>
      
      <div className="flex items-center gap-3">
        {user ? (
          <>

            <span className="mr-4 text-muted">
              {user.name}
              {user.role === 'admin' && (
                <span className="ml-2 bg-elevated text-accent text-xs font-semibold px-2 py-1 rounded">Admin</span>
              )}
            </span>

            <button
              onClick={handleLogout}
              className="bg-transparent border border-muted text-foreground bg-surface px-4 py-2 rounded hover:bg-elevated transition-colors"
            >
              Logout
            </button>

          </>
        ) : (
          <>
            <Link 
              to="/login" 
              className="bg-transparent border border-muted text-foreground bg-surface px-4 py-2 rounded hover:bg-elevated transition-colors"
            >
            Login
            </Link>

            <Link
              to="/register"
              className="text-white bg-primary px-4 py-2 rounded hover:bg-primaryHover"
            >
              Register
            </Link>
          </>
        )}

        <DarkThemeToggle />
      </div>
    </nav>
  );
};

export default Navbar;
