import { useUnit } from 'effector-react';
import browser from 'webextension-polyfill';

import { Button } from '@cloud-ru/ds-button';
import {
  DaySVG,
  LaptopPhoneSVG,
  NightSVG,
  PlusSVG,
  SettingsSVG,
  ThemeContrastSVG,
} from '@cloud-ru/ds-icons/interface/system';
import { GitHubLogo } from '@cloud-ru/ds-icons/logos';
import { Droplist, ItemId } from '@cloud-ru/ds-list';
import { Tooltip } from '@cloud-ru/ds-tooltip';

import { $requestProfiles, $selectedRequestProfile, profileAdded } from '#entities/request-profile/model';
import { $currentTheme, currentThemeChanged } from '#entities/themeMode/model';
import { ThemeMode } from '#shared/constants';
import { SetRequestProfile } from '#widgets/sidebar/components/SetRequestProfile';

import packageJson from '../../../package.json';
import * as S from './styled';

const CLOUDHOOD_GITHUB_URL = packageJson.homepage;

export function Sidebar() {
  const [currentTheme, toggleTheme, selectedProfileId, handleAddProfile, profiles] = useUnit([
    $currentTheme,
    currentThemeChanged,
    $selectedRequestProfile,
    profileAdded,
    $requestProfiles,
  ]);

  const handleGithubIconClick = () => window.open(CLOUDHOOD_GITHUB_URL, '_blank')?.focus();
  const handleSettingsClick = () => {
    browser.runtime.openOptionsPage();
  };

  return (
    <S.Wrapper>
      <S.ProfilesWrapper>
        {profiles.map((profile, index) => (
          <SetRequestProfile
            key={profile.id.toString()}
            index={index}
            isSelected={profile.id === selectedProfileId}
            profileId={profile.id}
            profileName={profile.name ?? `Profile ${index + 1}`}
          />
        ))}
      </S.ProfilesWrapper>

      <S.IconButtonWrapper>
        <Button
          view='function'
          appearance='neutral'
          onClick={handleAddProfile}
          size='l'
          icon={<PlusSVG />}
          data-test-id='add-profile-button'
        />

        <S.IconButtonBottomWrapper>
          <Droplist
            data-test-id='sidebar-theme-menu'
            placement='right-end'
            selection={{
              mode: 'single',
              value: currentTheme,
              onChange: (value: ItemId) => toggleTheme(value as ThemeMode),
            }}
            items={[
              {
                id: ThemeMode.Light,
                'data-test-id': 'sidebar-theme-light',
                content: { 'data-test-id': 'sidebar-theme-light-label', label: 'Light' },
                beforeContent: <DaySVG />,
              },
              {
                id: ThemeMode.Dark,
                'data-test-id': 'sidebar-theme-dark',
                content: { 'data-test-id': 'sidebar-theme-dark-label', label: 'Dark' },
                beforeContent: <NightSVG />,
              },
              {
                id: ThemeMode.System,
                'data-test-id': 'sidebar-theme-system',
                content: { 'data-test-id': 'sidebar-theme-system-label', label: 'System' },
                beforeContent: <LaptopPhoneSVG />,
              },
            ]}
          >
            <Button
              view='function'
              appearance='neutral'
              size='l'
              icon={<ThemeContrastSVG />}
              data-test-id='theme-toggle-button'
            />
          </Droplist>

          <Tooltip data-test-id='settings-tooltip' tip='Settings' placement='right'>
            <Button
              view='function'
              appearance='neutral'
              size='l'
              icon={<SettingsSVG />}
              onClick={handleSettingsClick}
              aria-label='Settings'
              data-test-id='settings-button'
            />
          </Tooltip>

          <Button
            view='function'
            appearance='neutral'
            onClick={handleGithubIconClick}
            size='l'
            icon={<GitHubLogo />}
            data-test-id='github-link-button'
          />
        </S.IconButtonBottomWrapper>
      </S.IconButtonWrapper>
    </S.Wrapper>
  );
}
