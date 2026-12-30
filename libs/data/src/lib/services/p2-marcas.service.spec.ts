import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN, ApiConfig } from '@mnv-autos-clientes/shared';

import { P2MarcasService } from './p2-marcas.service';

const testApiConfig: ApiConfig = {
  apiPaths: { login: '/login', autos: '/autos' },
  technicalCredentials: { usuario: 'test' }
};

describe('P2MarcasService', () => {
  let service: P2MarcasService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG_TOKEN, useValue: testApiConfig }
      ]
    });
    service = TestBed.inject(P2MarcasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
