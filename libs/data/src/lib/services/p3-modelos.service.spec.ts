import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN, ApiConfig } from '@mnv-autos-clientes/shared';

import { P3ModelosService } from './p3-modelos.service';

const testApiConfig: ApiConfig = {
  apiPaths: { login: '/login', autos: '/autos' },
  technicalCredentials: { usuario: 'test' }
};

describe('P3ModelosService', () => {
  let service: P3ModelosService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG_TOKEN, useValue: testApiConfig }
      ]
    });
    service = TestBed.inject(P3ModelosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
