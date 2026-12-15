export const environment = {
	production: false,
	sso: {
		url: 'https://ssointe.caser.local/auth/',
		realm: 'integration',
		clientId: 'front-desktop'
	},
	versionTag: 'DOCKER',
	googleMapsApiKey: 'AIzaSyAByX_2h0IAdnLtayGagZzap26gGcdc3vw',
	test: 'test-environment',
	configFile: 'assets/config/config.json',
	apiPaths: {
		login: '/mnv-seguridad-sb/auth/login',
		autos: '/mnv-bff-autos-clientes-sb'
	},
	technicalCredentials: {
		usuario: 'AC_ASIST_PYMES_ED',
		password: 'Entra1234*'
	}
};
