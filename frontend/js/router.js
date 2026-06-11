/**
 * router.js - Simple hash-based router for SPA navigation.
 */

const Router = {
    routes: {},
    currentRoute: null,
    
    init() {
        window.addEventListener('hashchange', () => this.handleRoute());
        // Handle initial route
        if (!window.location.hash) {
            window.location.hash = '#/dashboard';
        } else {
            this.handleRoute();
        }
    },
    
    addRoute(path, handler) {
        this.routes[path] = handler;
    },
    
    async handleRoute() {
        const hash = window.location.hash || '#/dashboard';
        
        // Basic pattern matching for routes with params like /ranking/editor/:id
        let matchedRoute = null;
        let params = {};
        
        for (const route in this.routes) {
            const routeParts = route.split('/');
            const hashParts = hash.split('/');
            
            if (routeParts.length === hashParts.length) {
                let match = true;
                const tempParams = {};
                
                for (let i = 0; i < routeParts.length; i++) {
                    if (routeParts[i].startsWith(':')) {
                        tempParams[routeParts[i].substring(1)] = hashParts[i];
                    } else if (routeParts[i] !== hashParts[i]) {
                        match = false;
                        break;
                    }
                }
                
                if (match) {
                    matchedRoute = route;
                    params = tempParams;
                    break;
                }
            }
        }
        
        if (matchedRoute) {
            this.currentRoute = matchedRoute;
            this.updateSidebarState(matchedRoute);
            await this.routes[matchedRoute](params);
            if (window.refreshIcons) window.refreshIcons();
        } else {
            console.warn('Route not found:', hash);
            window.location.hash = '#/dashboard';
        }
    },
    
    updateSidebarState(route) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            const dataRoute = link.getAttribute('data-route');
            if (route.includes(dataRoute)) {
                link.classList.add('active');
            }
        });
    },
    
    navigate(hash) {
        window.location.hash = hash;
    }
};
