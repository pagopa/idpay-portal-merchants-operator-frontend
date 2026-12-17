import React, { useEffect, useState } from 'react';
import ROUTES from '../routes';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { currentInitiativeSelector, setCurrentInitiativeId } from '../redux/slices/initiativesSlice';
import { Navigate, useParams } from 'react-router-dom';
import { useScopedTranslation } from '../hooks/useScopedTranslation';
import { useInitiativeStatusAction } from '../hooks/useInitiativeStatusAction';

type Props = {
    children: React.ReactNode;
    route: string;
};
const WithInitiativeGuard: React.FC<Props> = ({ children, route }) => {
    const [isValidRoute, setIsValidRoute] = useState<boolean>(true);
    const { initiativeId } = useParams()
    const { config } = useScopedTranslation()
    const forbiddenRoutes = config<Array<string>>('commons.permissions.closedRoutes')
    const initiativeRoutes = config<Array<string>>('routes')
    const commonRoutes = config<Array<string>>('commons.routes')
    const dispatch = useAppDispatch()
    const selectedInitiative = useAppSelector((state) => currentInitiativeSelector(state, initiativeId));
    const { isActionPermitted } = useInitiativeStatusAction(initiativeId);

    const isMatched = forbiddenRoutes.includes(route)

    useEffect(() => {
        dispatch(setCurrentInitiativeId(initiativeId))
    }, [dispatch, initiativeId])

    useEffect(() => {
        const isForbidden = (initiativeId && !selectedInitiative) || (!isActionPermitted && isMatched)
        const availableRoutes = [...initiativeRoutes, ...commonRoutes]
        setIsValidRoute(isForbidden ? false : availableRoutes.includes(route))
    }, [commonRoutes, initiativeId, initiativeRoutes, isActionPermitted, isMatched, route, selectedInitiative]);

    if (!isValidRoute) {
        return (<Navigate to={ROUTES.INITIATIVES_LIST} replace />);
    }

    return <React.Fragment key={initiativeId}>{children}</React.Fragment>;
};

export default WithInitiativeGuard;
