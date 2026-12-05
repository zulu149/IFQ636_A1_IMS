import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axiosInstance from '../axiosConfig';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import Spinner from '../components/Spinner';
import { Button } from 'flowbite-react';

const ROLE_LABELS = { admin: 'Admin', customer: 'Customer' };

const Users = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState(location.state?.message || '');
  const [actionError, setActionError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await axiosInstance.get('/api/users');
        setUsers(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load users.');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [reloadKey]);

  const deleteUser = async () => {
    setBusy(true);
    setActionError('');
    setMessage('');
    try {
      await axiosInstance.delete(`/api/users/${pendingDelete._id}`);
      setUsers((current) => current.filter((item) => item._id !== pendingDelete._id));
      setMessage(`${pendingDelete.name} deleted.`);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to delete the user.');
    } finally {
      setBusy(false);
      setPendingDelete(null);
    }
  };

  const renderContent = () => {
    if (loading) return <Spinner label="Loading users..." />;

    if (error) {
      return (
        <Alert>
          {error}{' '}
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="underline font-semibold">
            Try again
          </button>
        </Alert>
      );
    }

    return (
      <div className="bg-surface rounded-lg border border-border overflow-x-auto text-foreground">
        <table className="w-full text-left text-sm">
          <thead className="bg-elevated text-sm text-foreground">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => {
              const isSelf = item._id === user.id;
              return (
                <tr key={item._id} className="border-t border-border hover:bg-elevated transition-colors">
                  <td className="p-3 font-medium">
                    {item.name}
                    {isSelf && <span className="ml-2 text-muted">(you)</span>}
                  </td>
                  <td className="p-3">{item.email}</td>
                  <td className="p-3">{ROLE_LABELS[item.role]}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Button as={Link} to={`/users/${item._id}/edit`} size="xs" outline>
                        Edit
                      </Button>
                      {!isSelf && (
                        <Button type="button" size="xs" color="red" outline onClick={() => setPendingDelete(item)}>
                          Delete
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto p-6 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-semibold">Users</h1>
        <Button as={Link} to="/users/new">
          New user
        </Button>
      </div>

      {message && <Alert type="success">{message}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}

      {renderContent()}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${pendingDelete?.name}?`}
        message="This user's account will be permanently deleted."
        confirmLabel="Delete user"
        danger
        busy={busy}
        onConfirm={deleteUser}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};

export default Users;
