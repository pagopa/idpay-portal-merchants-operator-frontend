import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { useParams, Navigate } from 'react-router-dom';
import {
  currentInitiativeSelector,
  setCurrentInitiativeId,
} from '../redux/slices/initiativesSlice';
import { useInitiativeStatusAction } from '../hooks/useInitiativeStatusAction';
import { useScopedTranslation } from '../hooks/useScopedTranslation';
import ROUTES from '../routes';
import WithInitiativeGuard from './withInitiativeGuard';

const mockDispatch = vi.fn();

vi.mock('../hooks/useScopedTranslation', () => ({
  useScopedTranslation: vi.fn(),
}));

vi.mock('../hooks/useInitiativeStatusAction', () => ({
  useInitiativeStatusAction: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useParams: vi.fn(),
  Navigate: vi.fn(() => null),
}));

vi.mock('../redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: vi.fn((selectorFn) => selectorFn({})),
}));

vi.mock('../redux/slices/initiativesSlice', () => ({
  currentInitiativeSelector: vi.fn(),
  setCurrentInitiativeId: vi.fn((id) => ({
    type: 'initiatives/setCurrentInitiativeId',
    payload: id,
  })),
}));

vi.mock('../routes', () => ({
  default: {
    INITIATIVES_LIST: '/initiatives-list',
  },
}));

describe('WithInitiativeGuard', () => {
  const mockConfig = vi.fn((key: string) => {
    if (key === 'commons.permissions.closedRoutes') {
      return ['closedRoute'];
    }
    if (key === 'routes') {
      return ['purchaseManagement', 'closedRoute'];
    }
    return [];
  });

  beforeEach(() => {
    vi.clearAllMocks();
    (useInitiativeStatusAction as Mock).mockReturnValue({ isActionPermitted: true });
    (useScopedTranslation as Mock).mockReturnValue({
      config: mockConfig,
    });
  });

  const Child = () => <div>Protected Content</div>;

  it('renders children and dispatches setCurrentInitiativeId when no initiativeId is present and route is available', () => {
    (useParams as Mock).mockReturnValue({});
    (currentInitiativeSelector as Mock).mockReturnValue(undefined);

    render(
      <WithInitiativeGuard route='purchaseManagement'>
        <Child />
      </WithInitiativeGuard>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    expect(mockDispatch).toHaveBeenCalledWith(setCurrentInitiativeId(undefined));
    expect(Navigate).not.toHaveBeenCalled();
  });

  it('renders children when route and initiative are valid', () => {
    (useParams as Mock).mockReturnValue({ initiativeId: '123' });
    (currentInitiativeSelector as Mock).mockReturnValue({ initiativeId: '123' });

    render(
      <WithInitiativeGuard route='purchaseManagement'>
        <Child />
      </WithInitiativeGuard>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    expect(mockDispatch).toHaveBeenCalledWith(setCurrentInitiativeId('123'));
    expect(Navigate).not.toHaveBeenCalled();
  });

  it('redirects when route is not in availableRoutes', () => {
    (useParams as Mock).mockReturnValue({ initiativeId: '123' });
    (currentInitiativeSelector as Mock).mockReturnValue({ initiativeId: '123' });

    render(
      <WithInitiativeGuard route='unavailableRoute'>
        <Child />
      </WithInitiativeGuard>
    );

    expect(Navigate).toHaveBeenCalledWith(
      expect.objectContaining({ to: ROUTES.INITIATIVES_LIST, replace: true }),
      {}
    );
  });

  it('redirects when initiativeId is present but selectedInitiative is missing', () => {
    (useParams as Mock).mockReturnValue({ initiativeId: '999' });
    (currentInitiativeSelector as Mock).mockReturnValue(undefined);

    render(
      <WithInitiativeGuard route='purchaseManagement'>
        <Child />
      </WithInitiativeGuard>
    );

    expect(Navigate).toHaveBeenCalledWith(
      expect.objectContaining({ to: ROUTES.INITIATIVES_LIST, replace: true }),
      {}
    );
  });

  it('redirects when action is not permitted and route is matched in forbidden routes', () => {
    (useParams as Mock).mockReturnValue({ initiativeId: '123' });
    (currentInitiativeSelector as Mock).mockReturnValue({ initiativeId: '123' });
    (useInitiativeStatusAction as Mock).mockReturnValue({ isActionPermitted: false });

    render(
      <WithInitiativeGuard route='closedRoute'>
        <Child />
      </WithInitiativeGuard>
    );

    expect(Navigate).toHaveBeenCalledWith(
      expect.objectContaining({ to: ROUTES.INITIATIVES_LIST, replace: true }),
      {}
    );
  });

  it('renders children when action is not permitted but route is not in forbidden routes', () => {
    (useParams as Mock).mockReturnValue({ initiativeId: '123' });
    (currentInitiativeSelector as Mock).mockReturnValue({ initiativeId: '123' });
    (useInitiativeStatusAction as Mock).mockReturnValue({ isActionPermitted: false });

    render(
      <WithInitiativeGuard route='purchaseManagement'>
        <Child />
      </WithInitiativeGuard>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    expect(Navigate).not.toHaveBeenCalled();
  });
});