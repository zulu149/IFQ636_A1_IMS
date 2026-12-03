import { useState, useEffect } from 'react';
import { useNavigate} from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import profileService from '../services/ProfileService';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import { Button } from 'flowbite-react';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // Fetch profile data from the backend
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const data = await profileService.getProfile();
        setFormData({
          name: data.name,
          email: data.email,
          organization: data.organization || '',
          address: data.address,
          password: '',
          confirmPassword: '',
        });
      } catch (error) {
        alert('Failed to fetch profile. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (user) fetchProfile();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    const { confirmPassword, password, ...profile } = formData;
    if (password) profile.password = password;

    setLoading(true);
    try {
      await profileService.updateProfile(profile);
      setFormData({ ...formData, password: '', confirmPassword: ''});
      alert('Profile updated successfully!');
    } catch (error) {
      alert('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await profileService.deleteAccount();
      logout();
      navigate('/login');
    } catch (error) {
      alert('Failed to delete account. Please try again.');
      setDeleting(false);
    }
  };

  if (loading) {
      return <Spinner label="Loading profile..." />;
  }

  return (
    <div className="max-w-md mx-auto pt-20 px-4 pb-8">
      <form onSubmit={handleSubmit} className="bg-surface text-foreground p-6 border border-border rounded-lg">
        <h1 className="text-2xl font-semibold mb-6 text-center">Your Profile</h1>
        <FormField
          label="Name"
          id="profile-name"
          type="text"
          placeholder="Name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        />
        <FormField
          label="Email"
          id="profile-email"
          type="text"
          placeholder="Email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        />
        <FormField
          label="Organization (Optional)"
          id="profile-Organization"
          type="text"
          placeholder="Organization"
          value={formData.organization}
          onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
        />
        <FormField
          label="Address"
          id="profile-Address"
          type="text"
          placeholder="Address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
        />
        <FormField
          label="New password"
          id="profile-password"
          type="password"
          placeholder=" "
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        />
        <FormField
          label="Confirm new password"
          id="profile-confirm-password"
          type="password"
          placeholder="Confirm password"
          value={formData.confirmPassword}
          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
        />
        <Button type="submit" className="w-full">
          {loading ? 'Updating...' : 'Update Profile'}
        </Button>
      </form>

      <div className="mt-6 bg-surface text-foreground p-6 border border-red-500 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Delete account</h2>
        <p className="text-sm mb-4">Permanently remove your account and all of its data.</p>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="w-full px-4 py-2 rounded-lg text-white text-sm font-medium bg-red-600 hover:bg-red-700"
          >
            Delete Account
          </button>
      </div>

      {showDeleteModal && (
        <DeleteAccountModal
          deleting={deleting}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteAccount}
        />
      )}
    </div>
  );
};

const CONFIRM_WORD = 'DELETE';

const DeleteAccountModal = ({ onCancel, onConfirm, deleting }) => {
  const [typedText, setTypedText] = useState('');

  const canDelete = typedText === CONFIRM_WORD && !deleting;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-title"
    >
      <div className="w-full max-w-sm bg-surface text-foreground border border-border rounded-lg p-6">
        <h2 id="delete-account-title" className="text-xl font-semibold mb-2">
          Delete your account?
        </h2>
        <p className="mb-4 text-sm">
          This permanently deletes your account and cannot be undone. Type {' '}
          <strong>{CONFIRM_WORD}</strong> below to confirm.
        </p>

        <FormField
          label={'Type DELETE to confirm'}
          id="delete-confirm"
          type="text"
          placeholder="DELETE"
          value={typedText}
          onChange={(e) => setTypedText(e.target.value)}
          />

          <div className="flex justify-end gap-2 mt-4">
            <button color ="gray" onClick={onCancel} disabled={deleting}>
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={!canDelete}
              className="px-4 py-2 rounded-lg text-white text-sm font-medium b g-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? 'Deleting...' : 'Delete account'}
              </button>
          </div>
      </div>
    </div>
  );
};
export default Profile;
