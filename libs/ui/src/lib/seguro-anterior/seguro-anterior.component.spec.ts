import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SeguroAnteriorComponent } from './seguro-anterior.component';

describe('SeguroAnteriorComponent', () => {
    let component: SeguroAnteriorComponent;
    let fixture: ComponentFixture<SeguroAnteriorComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SeguroAnteriorComponent]
        }).compileComponents();

        fixture = TestBed.createComponent(SeguroAnteriorComponent);
        component = fixture.componentInstance;
        await fixture.whenStable();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
