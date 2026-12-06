import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosInstance from '../axiosConfig';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import { hasErrors, validateUser } from '../utils/validation';
import { Button } from 'flowbite-react';

const EMPTY_FORM = { name: '', email: '', role: 'customer', password: '' };

const UserForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const isSelf = isEdit && id === user.id;
  const navigate = useNavigate();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      try {
        const response = await axiosInstance.get(`/api/users/${id}`);
        const { name, email, role } = response.data;
        setFormData({ name, email, role, password: '' });
      } catch (error) {
        setLoadError(error.response?.status === 404 ? 'User not found.' : 'Failed to load the user. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateUser(formData, !isEdit);
    setErrors(validationErrors);
    setServerError('');
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      const payload = { name: formData.name.trim(), email: formData.email.trim(), role: formData.role };
      if (formData.password) payload.password = formData.password;
      if (isEdit) await axiosInstance.put(`/api/users/${id}`, payload);
      else await axiosInstance.post('/api/users', payload);
      navigate('/users', { state: { message: isEdit ? 'User updated.' : 'User created.' } });
    } catch (error) {
      const data = error.response?.data;
      if (data?.errors) setErrors(data.errors);
      else setServerError(data?.message || 'Failed to save the user. Please try again.');
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading user..." />;

  if (loadError) {
    return (
      <div className="max-w-md mx-auto p-6 text-foreground">
        <Alert>{loadError}</Alert>
        <Link to="/users" className="text-accent hover:underline">Back to users</Link>
      </div>
    );
  }

  const setField = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });
  const submitLabel = isEdit ? 'Save changes' : 'Create user';

  return (
    <div className="max-w-md mx-auto p-6 text-foreground">
      <Link to="/users" className="text-accent hover:underline text-sm">
        ← Back
      </Link>
      <form onSubmit={handleSubmit} noValidate className="bg-surface p-6 border border-border rounded-lg mt-2">
        <h1 className="text-2xl font-semibold mb-6">{isEdit ? 'Edit user' : 'New user'}</h1>
        {serverError && <Alert>{serverError}</Alert>}

        <FormField
          id="name"
          label="Name"
          value={formData.name}
          onChange={setField('name')}
          error={errors.name}
        />
        <FormField
          id="email"
          type="email"
          label="Email"
          value={formData.email}
          onChange={setField('email')}
          error={errors.email}
        />
        <FormField
          as="select"
          id="role"
          label="Role"
          value={formData.role}
          onChange={setField('role')}
          error={errors.role}
          disabled={isSelf}
        >
          <option value="customer">Customer</option>
          <option value="admin">Admin</option>
        </FormField>
        <FormField
          id="password"
          type="password"
          label={isEdit ? 'New password (optional)' : 'Password'}
          placeholder={isEdit ? 'Leave blank to keep the current password' : ''}
          autoComplete="new-password"
          value={formData.password}
          onChange={setField('password')}
          error={errors.password}
        />

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </form>
    </div>
  );
};

export default UserForm;
