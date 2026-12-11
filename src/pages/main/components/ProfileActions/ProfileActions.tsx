import { useUnit } from 'effector-react';

import { Tabs } from '@cloud-ru/ds-tabs';

import { $isPaused } from '#entities/is-paused/model';
import { $activeProfileActionsTab, profileActionsTabChanged } from '#entities/profile-actions';
import {
  $selectedProfileActiveRequestCookiesCount,
  $selectedProfileActiveRequestHeadersCount,
  $selectedProfileActiveUrlFiltersCount,
} from '#entities/request-profile/model';
import { getCounterProps } from '#shared/utils/getCounterProps';

import { CookiesActions } from './CookiesActions';
import { RequestHeadersActions } from './RequestHeadersActions';
import * as S from './styled';
import { UrlFiltersActions } from './UrlFiltersActions';

export function ProfileActions() {
  const [
    isPaused,
    activeTab,
    activeRequestHeadersCount,
    activeRequestCookiesCount,
    activeUrlFiltersCount,
    onTabChange,
  ] = useUnit([
    $isPaused,
    $activeProfileActionsTab,
    $selectedProfileActiveRequestHeadersCount,
    $selectedProfileActiveRequestCookiesCount,
    $selectedProfileActiveUrlFiltersCount,
    profileActionsTabChanged,
  ]);

  return (
    <S.Content>
      <Tabs value={activeTab} onChange={onTabChange}>
        <Tabs.TabBar data-test-id='profile-actions-tab-bar'>
          <Tabs.Tab
            counter={getCounterProps(activeRequestHeadersCount)}
            data-test-id='headers-tab'
            label='Headers'
            value='headers'
          />
          <Tabs.Tab
            counter={getCounterProps(activeRequestCookiesCount)}
            data-test-id='cookies-tab'
            label='Request cookies'
            value='cookies'
          />
          <Tabs.Tab
            data-test-id='url-filters-tab'
            label='URL Filters'
            counter={getCounterProps(activeUrlFiltersCount)}
            value='url-filters'
          />
        </Tabs.TabBar>
        <Tabs.TabContent data-test-id='headers-tab-content' value='headers'>
          <RequestHeadersActions />
        </Tabs.TabContent>
        <Tabs.TabContent data-test-id='cookies-tab-content' value='cookies'>
          <CookiesActions />
        </Tabs.TabContent>
        <Tabs.TabContent data-test-id='url-filters-tab-content' value='url-filters'>
          <UrlFiltersActions />
        </Tabs.TabContent>
      </Tabs>

      <S.StyledBackdrop data-open={isPaused || undefined} />
    </S.Content>
  );
}
