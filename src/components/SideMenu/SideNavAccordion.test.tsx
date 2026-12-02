import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation } from 'react-router-dom';
import { SideNavAccordion } from './SideNavAccordion';
import { PointOfSaleInitiativeDetailedDTO } from '../../api/generated/data-contracts';

const mockNavigate = vi.fn();
const mockConfig = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal<typeof import('react-router-dom')>();
    return {
        ...actual,
        useNavigate: () => mockNavigate,
        useLocation: vi.fn(),
    };
});

vi.mock('../../hooks/useScopedTranslation', () => ({
    useScopedTranslation: () => ({
        t: (key: string) => key,
        config: mockConfig,
    }),
}));

vi.mock('./config', () => ({
    config: [
        { key: '1', title: 'mockTitle1', route: '/base/:initiativeId/route1', icon: 'icon1', dataTestId: 'test-item-1' },
        { key: '2', title: 'mockTitle2', route: '/base/:initiativeId/route2', icon: 'icon2', dataTestId: 'test-item-2' },
        { key: '3', title: 'mockTitle3', route: '/base/:initiativeId/route3', icon: 'icon3', dataTestId: 'test-item-3' }
    ]
}));

vi.mock('./SideNavItem', () => ({
    default: (props: any) => (
        <div
            data-testid={props['data-testid']}
            onClick={props.handleClick}
            data-hidelabels={props.hideLabels}
            data-level={props.level}
        >
            {props.title} {props.isSelected ? 'selected' : ''}
        </div>
    )
}));

describe('SideNavAccordion', () => {
    const mockItem = {
        initiativeId: 'init-123',
        initiativeName: 'Point Of Sale Initiative'
    } as PointOfSaleInitiativeDetailedDTO;

    beforeEach(() => {
        vi.clearAllMocks();
        (useLocation as any).mockReturnValue({ pathname: '/' });
        mockConfig.mockReturnValue(['1', '2']);
    });

    it('renders initials inside tooltip and hides labels when isOpen is false', async () => {
        render(<SideNavAccordion item={mockItem} isOpen={false} defaultOpen={true} />);
        const initials = screen.getByText('POSI');
        expect(initials).toBeInTheDocument();
        expect(screen.getByTestId('test-item-1')).toHaveAttribute('data-hidelabels', 'true');

        fireEvent.mouseOver(initials);
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Point Of Sale Initiative');
    });

    it('renders full initiative name and shows labels when isOpen is true', () => {
        render(<SideNavAccordion item={mockItem} isOpen={true} defaultOpen={true} />);
        expect(screen.getByText('Point Of Sale Initiative')).toBeInTheDocument();
        expect(screen.queryByText('POSI')).not.toBeInTheDocument();
        expect(screen.getByTestId('test-item-1')).toHaveAttribute('data-hidelabels', 'false');
    });

    it('keeps accordion collapsed when neither defaultOpen nor matching pathname is provided', () => {
        render(<SideNavAccordion item={mockItem} isOpen={true} />);
        const accordionHeader = screen.getByRole('button', { name: 'Point Of Sale Initiative' });
        expect(accordionHeader).toHaveAttribute('aria-expanded', 'false');
        expect(accordionHeader).toHaveAttribute('aria-controls', 'panel-init-123-content');
        expect(accordionHeader).toHaveAttribute('id', 'panel-init-123-header');
        expect(screen.getByTestId('test-item-1')).not.toBeVisible();
    });

    it('expands accordion automatically when defaultOpen is true', () => {
        render(<SideNavAccordion item={mockItem} defaultOpen={true} />);
        const accordionHeader = screen.getByRole('button', { name: 'Point Of Sale Initiative' });
        expect(accordionHeader).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByTestId('test-item-1')).toBeVisible();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('expands accordion automatically when location pathname includes initiativeId', () => {
        (useLocation as any).mockReturnValue({ pathname: '/init-123/details' });
        render(<SideNavAccordion item={mockItem} />);
        const accordionHeader = screen.getByRole('button', { name: 'Point Of Sale Initiative' });
        expect(accordionHeader).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByTestId('test-item-1')).toBeVisible();
    });

    it('calls navigate with the first filtered config route when accordion is changed', () => {
        mockConfig.mockReturnValue(['2', '3']);
        render(<SideNavAccordion item={mockItem} />);
        const accordionHeader = screen.getByRole('button', { name: 'Point Of Sale Initiative' });
        fireEvent.click(accordionHeader);
        expect(mockNavigate).toHaveBeenCalledWith('/base/init-123/route2', { replace: true });
    });

    it('renders only filtered SideNavItem components based on routes config when expanded', () => {
        render(<SideNavAccordion item={mockItem} isOpen={true} defaultOpen={true} />);
        expect(screen.getByTestId('test-item-1')).toBeInTheDocument();
        expect(screen.getByTestId('test-item-2')).toBeInTheDocument();
        expect(screen.queryByTestId('test-item-3')).not.toBeInTheDocument();
        expect(screen.getByTestId('test-item-1')).toHaveAttribute('data-level', '0');
        expect(screen.getByText('mockTitle1')).toBeInTheDocument();
        expect(screen.getByText('mockTitle2')).toBeInTheDocument();
    });

    it('renders no SideNavItem components when routes config is empty', () => {
        mockConfig.mockReturnValue([]);
        render(<SideNavAccordion item={mockItem} isOpen={true} defaultOpen={true} />);
        expect(screen.queryByTestId('test-item-1')).not.toBeInTheDocument();
        expect(screen.queryByTestId('test-item-2')).not.toBeInTheDocument();
        expect(screen.queryByTestId('test-item-3')).not.toBeInTheDocument();
    });

    it('triggers navigation when a SideNavItem is clicked', () => {
        render(<SideNavAccordion item={mockItem} isOpen={true} defaultOpen={true} />);
        fireEvent.click(screen.getByTestId('test-item-2'));
        expect(mockNavigate).toHaveBeenCalledWith('/base/init-123/route2', { replace: true });
    });

    it('passes isSelected as true to SideNavItem if location matches path', () => {
        (useLocation as any).mockReturnValue({ pathname: '/base/init-123/route1' });
        render(<SideNavAccordion item={mockItem} isOpen={true} />);
        expect(screen.getByText('mockTitle1 selected')).toBeInTheDocument();
        expect(screen.queryByText('mockTitle2 selected')).not.toBeInTheDocument();
    });
});