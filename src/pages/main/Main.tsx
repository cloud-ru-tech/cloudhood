import { useUnit } from 'effector-react';
import { useMemo } from 'react';

import { Divider } from '@cloud-ru/ds-divider';
import { WarningSVG } from '@cloud-ru/ds-icons/interface/system';
import { Typography } from '@cloud-ru/ds-typography';

import { $dnrHealth } from '#entities/dnr-health/model';
import { $selectedProfileIndex } from '#entities/request-profile/model';
import { profileColorList } from '#shared/assets/colors';
import { Header } from '#widgets/header';
import { LazyModals } from '#widgets/modals';
import { Sidebar } from '#widgets/sidebar';

import { ProfileActions } from './components/ProfileActions';
import * as S from './styled';

export function MainPage() {
  const [selectedProfileIndex, dnrHealth] = useUnit([$selectedProfileIndex, $dnrHealth]);
  const hasDnrMismatch = dnrHealth !== null && !dnrHealth.ok;

  const colorMap = useMemo(
    () => profileColorList[selectedProfileIndex % profileColorList.length],
    [selectedProfileIndex],
  );

  return (
    <S.Wrapper>
      <Sidebar />

      <S.ColorLine color={colorMap?.background} />

      <Divider data-test-id='sidebar-divider' orientation='vertical' />

      <S.Content>
        <Header />

        <Divider data-test-id='header-divider' orientation='horizontal' />

        {hasDnrMismatch && (
          <S.DnrWarningBanner data-test-id='dnr-warning-banner'>
            <WarningSVG size={16} />
            <Typography as='span' variant='body' size='s'>
              {Boolean(dnrHealth.stuckRuleIds.length) && 'Some disabled rules may still be active. '}
              {dnrHealth.cookieFailure &&
                'Some cookies could not be applied or restored. Check site access and use a specific host. '}
              {(dnrHealth.headerFailure || (!dnrHealth.cookieFailure && !dnrHealth.rejectedHeaders?.length)) &&
                'Some header rules could not be updated. Check your URL filters and retry. '}
              {Boolean(dnrHealth.rejectedHeaders?.length) &&
                `The browser blocked changes to ${dnrHealth.rejectedHeaders?.join(', ')}.`}
              {process.env.BROWSER === 'safari' && dnrHealth.hasUnrecognizedHeaders && (
                <> For custom headers, try Safari Technology Preview 257 or later.</>
              )}
            </Typography>
          </S.DnrWarningBanner>
        )}

        <ProfileActions />

        <LazyModals />
      </S.Content>
    </S.Wrapper>
  );
}
