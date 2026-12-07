const observers = [];

const subscribe = (observer) => {
    observers.push(observer);
};

const notify = async (event) => {
    for (const observer of observers) {
        await observer.update(event);
    }
};

module.exports = { subscribe, notify };
