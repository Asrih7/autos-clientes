import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CoberturasOpcionalesComponent } from './coberturas-opcionales.component';
import { proveedoresDePrueba } from '../../../testing/test-providers';

describe('CoberturasOpcionalesComponent', () => {
    let component: CoberturasOpcionalesComponent;
    let fixture: ComponentFixture<CoberturasOpcionalesComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CoberturasOpcionalesComponent],
			providers: [...proveedoresDePrueba()]
        }).compileComponents();

        fixture = TestBed.createComponent(CoberturasOpcionalesComponent);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
