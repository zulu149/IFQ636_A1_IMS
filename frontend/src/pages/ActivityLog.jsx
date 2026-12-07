import { useEffect, useState } from 'react';
import axiosInstance from '../axiosConfig';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

const ActivityLog = () => {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const response = await axiosInstance.get('/api/activity');
        setActivity(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load the activity log.');
      } finally {
        setLoading(false);
      }
    };
    fetchActivity();
  }, []);

  const renderContent = () => {
    if (loading) return <Spinner label="Loading activity..." />;

    if (error) return <Alert>{error}</Alert>;

    return (
      <div className="bg-surface rounded-lg border border-border overflow-x-auto text-foreground">
        <table className="w-full text-left text-sm">
          <thead className="bg-elevated text-sm text-foreground">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">User</th>
              <th className="p-3">Action</th>
              <th className="p-3">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {activity.map((item) => (
              <tr key={item._id} className="border-t border-border hover:bg-elevated transition-colors">
                <td className="p-3">{new Date(item.createdAt).toLocaleString('en-AU')}</td>
                <td className="p-3">{item.userName}</td>
                <td className="p-3">{item.action.replace('_', ' ')}</td>
                <td className="p-3 font-medium">{item.invoiceNumber}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto p-6 text-foreground">
      <h1 className="text-2xl font-semibold mb-6">Activity Log</h1>

      {renderContent()}
    </div>
  );
};

export default ActivityLog;
