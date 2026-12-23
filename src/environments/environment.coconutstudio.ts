// Build-time config for the COCONUTSTUDIO subdomain (a per-organizer site on the CrowdPass platform).
//   ng build --configuration coconutstudio   |   ng serve --configuration coconutstudio
// Runs against the SAME CrowdPass backend/DB as crowdpass; only the branding + organizer filter
// differ. Theme is Coconut Studio's own warm Espresso & Caramel-Gold dark look
// (styles.coconutstudio.scss, wired in angular.json for this config).
//
// organizerId scopes this subdomain to one organizer (the backend applies the filter). It MUST
// match the OrganizerId stamped on the Coconut Studio event in the DB
// (see scripts/seed-coconutstudio-sooraj.sql).
export const environment = {
  production: true,
  apiUrl: 'https://crowdpass.azurewebsites.net',
  organizerId: 'C0C0A000-0000-4000-9000-0000000000C0' as string | null,   // Coconut Studio organizer
  appName: 'Coconut Studio',
  identityUrl: '',
  identityAPIUrl: '',
  stripe: {
    // Mirrors environment.crowdpass.ts (CrowdPass supplies the publishable key for this platform).
    testmode: false,
    publishableKey: '',
    testpublishableKey: ''
  },
  theme: {
    id: 'coconutstudio',
    name: 'Coconut Studio',
    domain: 'coconutstudio.crowdpass.co.uk',
    company: {
      name: 'Coconut Studio',
      logo: { text: 'COCONUT', sublabel: 'STUDIO', color: '#C98A3D', backgroundColor: '#17100B' },
      logoImage: 'https://eventmanagementimages.blob.core.windows.net/crowdpass/events/coconutstudio/Coconut%20Studio%20Logo-1.png',
      favicon: 'https://eventmanagementimages.blob.core.windows.net/crowdpass/events/coconutstudio/Coconut%20Studio%20Logo-1.png',
      primaryColor: '#17100B',
      secondaryColor: '#C98A3D',
      accentColor: '#E0B066',
      contact: { phone: '07747770328', email: 'info@coconutstudio.uk', address: 'Athena Events Venue, Queen St, Leicester LE1 1QD' }
    },
    navigation: {
      menuItems: [
        { label: 'Home', routerLink: '/', type: 'home', external: false },
        { label: 'Events', routerLink: '/events', type: 'events', external: false },
        // External page hosted on the main Coconut Studio site (opens in a new tab).
        { label: 'Contact', routerLink: 'https://coconutstudio.uk/', type: 'custom', external: true }
      ],
      showSearch: false,
      showCart: true
    },
    theme: {
      backgroundColor: '#17100B',
      textColor: '#F4ECE1',
      buttonColor: '#C98A3D',
      buttonTextColor: '#231307',
      glassBackground: 'rgba(255, 255, 255, 0.05)',
      glassBorder: 'rgba(201, 138, 61, 0.22)',
      headerStyle: 'minimal'
    },
    features: { enableAuth: true, enableCart: true, enableSearch: false, showContactInfo: true }
  }
};
