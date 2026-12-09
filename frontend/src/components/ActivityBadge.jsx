import {ACTION_LABELS, ACTION_STYLES} from '../utils/activityAction';

const ActivityBadge = ({ action }) => {
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium bg-elevated ${
                ACTION_STYLES[action] || 'text-muted border-muted'
            }`}
        >
            {ACTION_LABELS[action] || action}
        </span>
    );
};

export default ActivityBadge;