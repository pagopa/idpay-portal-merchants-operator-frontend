import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary, List, ListItemText, Tooltip } from '@mui/material';
import { config } from './config';
import SideNavItem from './SideNavItem';
import { generatePath, useLocation, useNavigate } from 'react-router-dom';
import { useScopedTranslation } from '../../hooks/useScopedTranslation';
import { PointOfSaleInitiativeDetailedDTO } from '../../api/generated/data-contracts';
import { useEffect, useState } from 'react';

type Props = {
    item: PointOfSaleInitiativeDetailedDTO;
    isOpen?: boolean
    defaultOpen?: boolean
};

export const SideNavAccordion = ({ item, isOpen, defaultOpen }: Props) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t, config: initiativeConfig } = useScopedTranslation();
    const routes = initiativeConfig<Array<string>>("routes");
    const [filteredRoutes, setFilteredRoutes] = useState<typeof config>([]);
    const { initiativeId, initiativeName } = item;
    const capitalLetters = initiativeName.split('').filter((letter) => letter.match(/[A-Z]/)).join('')
    const isAccordionExpanded = location.pathname.includes(`/${initiativeId}`) || defaultOpen

    useEffect(() => {
        if(isAccordionExpanded && item) {
            setFilteredRoutes(config.filter(({key}) => routes.includes(key)))
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAccordionExpanded, item])

    return (
        <Accordion
            expanded={isAccordionExpanded}
            disableGutters
            elevation={0}
            sx={{
                border: 'none',
                '&:before': { backgroundColor: '#fff' },
                width: '100%'
            }}
            onChange={() => navigate(generatePath(config[0].route, { initiativeId: initiativeId }), { replace: true })}
            data-testid="accordion-click-test"
        >
            <AccordionSummary
                className='name:side-menu-initiative'
                expandIcon={<ExpandMoreIcon />}
                aria-controls={`panel-${initiativeId}-content`}
                id={`panel-${initiativeId}-header`}
                aria-label={initiativeName}
            >
                {!isOpen ?
                    <Tooltip title={initiativeName}>
                        <ListItemText sx={{ wordBreak: 'break-word' }} primary={capitalLetters} />
                    </Tooltip> :
                    <ListItemText sx={{ wordBreak: 'break-word' }} primary={initiativeName} />
                }
            </AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
                <List disablePadding>
                    {filteredRoutes.map(({ key, title, route, icon, dataTestId }) => {
                        const path = generatePath(route, { initiativeId: initiativeId })
                        return <SideNavItem
                            key={key}
                            title={t(title)}
                            handleClick={() => navigate(path, { replace: true })}
                            isSelected={location.pathname === path}
                            icon={icon}
                            level={0}
                            data-testid={dataTestId}
                            hideLabels={!isOpen}
                        />
                    })}
                </List>
            </AccordionDetails>
        </Accordion>
    );
};
