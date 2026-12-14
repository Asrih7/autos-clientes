import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OtrasOpcionesComponent } from './otras-opciones.component';
import { proveedoresDePrueba } from '../../../testing/test-providers';

describe('OtrasOpcionesComponent', () => {
    let component: OtrasOpcionesComponent;
    let fixture: ComponentFixture<OtrasOpcionesComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [OtrasOpcionesComponent],
			providers: [...proveedoresDePrueba()]
        }).compileComponents();

        fixture = TestBed.createComponent(OtrasOpcionesComponent);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
