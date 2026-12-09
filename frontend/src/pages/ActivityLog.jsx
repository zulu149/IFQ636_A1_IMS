import { useEffect, useState } from 'react';
import axiosInstance from '../axiosConfig';

import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import EmptyState from '../components/EmptyState';
import ActivityBadge from '../components/ActivityBadge';


const ActivityLog = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activity, setActivity] = useState([]);

    useEffect(() => {
        let active = true;
        
        const fetchActivity = async () => {
            setLoading(true);
            setError('');
            try {
                const response = await axiosInstance.get('/api/activity-log');
                if (active) setActivity(response.data);
            } catch (err) {
                if (active) setError(err.response?.data?.message || 'Failed to load activity log.');
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchActivity();

        return () => {
            active = false;
        }
    }, []);


    const renderContent = () => {
        if (loading) {
            return <Spinner label='Loading activity log...' />;
        }

        if (error) {
            return <Alert>{error}</Alert>
        }

        if (activity.length === 0) {
            return (
                <EmptyState
                    title='No activity records yet'
                    message='Invoice and payment activity will appear here.'
                />
            );
        }

        return (
            <div className="bg-surface rounded-lg border border-border overflow-x-auto text-foreground">
            <table className='w-full text-left text-sm'>

                <thead className='bg-elevated text-muted'>
                    <tr>
                        <th scope='col' className='p-3'>Date / Time</th>
                        <th scope='col' className='p-3'>User</th>
                        <th scope='col' className='p-3'>Action</th>
                        <th scope='col' className='p-3'>Invoice</th>
                    </tr>
                </thead>

                <tbody>
                    {activity.map((record) =>  (
                        <tr
                        key={record._id}
                        className='border-t border-border hover:bg-elevated transition-colors'
                        >
                            <td className='p-3'>
                                {new Date(record.createdAt).toLocaleString(`en-AU`)}
                            </td>
                            <td className='p-3'>
                                {record.userName}
                            </td>
                            <td className='p-3'>
                                <ActivityBadge action={record.action} />
                            </td>
                            <td className='p-3 font-medium'>
                                {record.invoiceNumber}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        );
    };

    return (
        <div className="max-w-5xl mx-auto p-6 text-foreground">

        <div className="mb-6">
            <h1 className="text-2xl font-semibold">
                Activity Log
            </h1>
            <p className='text-muted text-sm mt-1'>
                Track invoice and payment activity across the system.
            </p>
        </div>

        {renderContent()}
        </div>
    );
};

export default ActivityLog;
