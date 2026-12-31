# Dependency security policy

[Русский](#ru) · [Workflow runs](https://github.com/cloud-ru-tech/cloudhood/actions/workflows/security-vulnerabilities.yml) · [Policy](../.github/security/security-policy.json)

Open **Multi-source vulnerability scan → Summary** for dependency paths and decisions.
Download `security-vulnerability-reports` for JSON reports and SARIF. The job combines pnpm audit, OSV and Trivy.
A failed scanner, broken report or invalid policy fails the check. A scanner flag for known exploitation always blocks, even for an existing or temporarily accepted finding.

| Scope | Block | Warn | Report only |
| --- | --- | --- | --- |
| Runtime or unknown | Critical, High | Moderate | Low |
| Build and development only | Critical | High | Moderate, Low |

The graph follows pnpm v9 lockfile snapshots, including optional edges. A runtime path wins for the same package and version.
Missing or unmatched versions are unknown. This estimates exposure. Bundle inclusion and code reachability require separate verification.

PRs targeting main compare advisory aliases, package, version, scope and severity against the base.
An unchanged blocking finding is reported. A different affected version, increased severity or a move from build to runtime can block.
Pushes to main, daily runs at 03:23 UTC and manual runs check the entire tree. A feature push alone needs an open PR to trigger the scan.
[Dependency Review](../.github/workflows/dependency-review.yml) is advisory on PRs into main. Other targets retain the previous checks.

Require **Multi-source vulnerability scan** in main branch rules. Review workflow and script changes carefully.
PRs use the base policy and [exceptions](../.github/security/vulnerability-exceptions.json). The first rollout uses embedded defaults when the base lacks a policy.
To change thresholds, edit the policy and corresponding tests. Run tests from the repository root with Node 20+, Python 3 and PyYAML 6.0.3.

```sh
node --test scripts/security/tests/*.test.mjs
```

## RU

[Запуски GitHub Actions](https://github.com/cloud-ru-tech/cloudhood/actions/workflows/security-vulnerabilities.yml) · [Пороги блокировки](../.github/security/security-policy.json) · [Исключения](../.github/security/vulnerability-exceptions.json)

В **Multi-source vulnerability scan → Summary** найдите идентификатор CVE или GHSA, версию пакета и цепочку зависимостей.
Полные отчёты pnpm audit, OSV и Trivy доступны в артефакте `security-vulnerability-reports`.

| Окружение | Блокировка | Предупреждение | Только отчёт |
| --- | --- | --- | --- |
| Runtime и неизвестное | Critical, High | Moderate | Low |
| Только сборка и разработка | Critical | High | Moderate, Low |

Если одна версия пакета нужна и расширению, и сборке, приоритет получает Runtime.
Например, HIGH в цепочке Vite даёт предупреждение, но та же версия в цепочке React блокирует новый риск.
Версии без точного совпадения получают статус Unknown. Граф строится по pnpm-lock.yaml и учитывает опциональные зависимости.
Чтобы подтвердить наличие уязвимого кода в расширении, отдельно проверьте сборки Chrome и Firefox.

- В PR в main проверка сравнивает уязвимость, пакет, версию, окружение и уровень риска с базовой веткой. Неизменившаяся проблема получает статус `present in baseline`. Смена уязвимой версии или переход из Build в Runtime могут заблокировать PR.
- При push в main, ручном запуске и ежедневно в 06:23 МСК проверяется всё дерево. Для автоматической проверки отдельной ветки откройте PR в main.
- Отметка сканера об известной эксплуатации блокирует проверку даже при наличии исключения. Сбой сканера, повреждённый JSON или ошибка конфигурации также останавливают проверку.
- Для запрета слияния включите **Multi-source vulnerability scan** в обязательные проверки main. В PR в main отдельная проверка Dependency Review носит информационный характер. Для других целевых веток действуют прежние правила.

В PR применяются пороги и исключения из базовой ветки. При первом запуске без файла политики действуют встроенные пороги из таблицы.
Изменения скриптов и workflow требуют ревью. При изменении порогов обновите тесты и запустите команду выше из корня проекта с Node 20+, Python 3 и PyYAML 6.0.3.
