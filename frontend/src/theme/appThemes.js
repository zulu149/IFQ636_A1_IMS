import { createTheme } from "flowbite-react";

const appTheme = createTheme({

    sidebar: {
        item: {
            base: "flex items-center justify-center rounded-lg p-2 text-base font-normal text-foreground hover:bg-elevated dark:text-foreground dark:hover:bg-elevated",
            active: "bg-primary text-white hover:bg-primaryHover dark:bg-primary dark:text-white dark:hover:bg-primaryHover"
        },
        root: {
            inner: "h-full overflow-y-auto overflow-x-hidden rounded bg-surface px-3 py-4 dark:bg-surface"
        }
    },

    drawer: {
        root: {
            base: "fixed z-40 overflow-y-auto bg-surface p-4 transition-transform dark:bg-surface"
        },

        header: {
            inner: {
                titleText: "mb-4 inline-flex items-center text-base font-semibold text-foreground dark:text-foreground",
                closeButton: "absolute end-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-transparent text-sm text-muted hover:bg-elevated hover:text-foreground dark:hover:bg-elevated dark:hover:text-foreground",
            }
        },     
    },

    button: {
        color: {
            default: "bg-primary text-white hover:bg-blue-700 focus:ring-accent dark:bg-primary dark:hover:bg-blue-700 dark:focus:ring-accent",
            alternative: "border border-border bg-elevated text-foreground hover:bg-background hover:text-accent focus:ring-accent dark:border-border dark:bg-elevated dark:text-foreground dark:hover:bg-background dark:hover:text-accent dark:focus:ring-accent"
        },
        outlineColor: {
            default: "border border-muted bg-transparent text-foreground hover:bg-elevated focus:ring-accent dark:border-muted dark:bg-transparent dark:text-foreground dark:hover:bg-elevated dark:focus:ring-accent",
        },
    },

    darkThemeToggle: {
        root: {
            base: "rounded border border-muted bg-surface p-2.5 text-foreground hover:bg-elevated focus:outline-none focus:ring-2 focus:ring-accent dark:text-foreground dark:hover:bg-elevated dark:focus:ring-accent",
        },
    },

});

export default appTheme;