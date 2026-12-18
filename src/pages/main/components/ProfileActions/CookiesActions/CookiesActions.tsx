import { useUnit } from 'effector-react';

import { Button } from '@cloud-ru/ds-button';
import { themeVars } from '@cloud-ru/ds-figma-variables';
import { NotifierInfoFilledSVG, PlusSVG } from '@cloud-ru/ds-icons/interface/system';
import { Tooltip } from '@cloud-ru/ds-tooltip';
import { Typography } from '@cloud-ru/ds-typography';

import { $isPaused } from '#entities/is-paused/model';
import { selectedProfileRequestCookiesAdded } from '#features/selected-profile-request-cookies/add/model';
import { ProfileActionsLayout } from '#shared/components';
import { RequestCookies } from '#widgets/request-cookies';

import { AllRequestCookiesCheckbox } from './AllRequestCookiesCheckbox';
import { RemoveAllRequestCookies } from './RemoveAllRequestCookies';
import * as S from './styled';

export function CookiesActions() {
  const [isPaused, handleAddRequestCookie] = useUnit([$isPaused, selectedProfileRequestCookiesAdded]);

  const onAddRequestCookie = () => {
    handleAddRequestCookie([{ disabled: false, name: '', value: '' }]);
  };

  const leftHeaderActions = (
    <>
      <AllRequestCookiesCheckbox />
      <Typography variant='title' size='m' data-test-id='profile-cookies-section'>
        Request cookies
      </Typography>
      <Tooltip
        data-test-id='request-cookies-help-tooltip'
        tip={
          <S.Ul>
            <S.Li>Use a specific host, such as https://example.com/* or *://example.com/*.</S.Li>
            <S.Li>Filtered cookies use the browser cookie store. Pause to restore unchanged session cookies.</S.Li>
            <S.Li>Persistent or broader-scope cookies are protected.</S.Li>
            <S.Li>Without filters, cookies are sent to all permitted sites.</S.Li>
          </S.Ul>
        }
        placement='top'
        trigger='click'
      >
        <NotifierInfoFilledSVG color={themeVars.sn.theme.color.primary.accent} cursor='pointer' />
      </Tooltip>
    </>
  );

  const rightHeaderActions = (
    <>
      <Button
        size='l'
        view='function'
        appearance='neutral'
        disabled={isPaused}
        data-test-id='add-request-cookie-button'
        icon={<PlusSVG />}
        onClick={onAddRequestCookie}
      />
      <RemoveAllRequestCookies />
    </>
  );

  return (
    <ProfileActionsLayout leftHeaderActions={leftHeaderActions} rightHeaderActions={rightHeaderActions}>
      <RequestCookies />
    </ProfileActionsLayout>
  );
}
