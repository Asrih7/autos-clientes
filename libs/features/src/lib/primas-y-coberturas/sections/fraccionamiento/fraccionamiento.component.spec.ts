import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FraccionamientoComponent } from './fraccionamiento.component';
import { proveedoresDePrueba } from '../../../testing/test-providers';

describe('FraccionamientoComponent', () => {
    let component: FraccionamientoComponent;
    let fixture: ComponentFixture<FraccionamientoComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [FraccionamientoComponent],
			providers: [...proveedoresDePrueba()]
        }).compileComponents();

        fixture = TestBed.createComponent(FraccionamientoComponent);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
