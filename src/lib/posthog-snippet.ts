/**
 * PostHog's loader, cookieless, as text: PostHog.astro inlines it and
 * Base.astro allows its hash in the CSP.
 */
import { posthogHost, posthogToken } from './analytics'
import { scriptHash } from './script-hash'
import { scriptLiteral } from './script-literal'

const snippet = (token: string, host: string) =>
    `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys getNextSurveyStep onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);posthog.init(${scriptLiteral(token)},{cookieless_mode:"always",api_host:${scriptLiteral(host)},defaults:"2026-01-30"})`

export const posthogSnippet = posthogToken
    ? snippet(posthogToken, posthogHost)
    : ''
// Computed once: a hash added after an await in a render can miss the header.
export const posthogSnippetHash = posthogSnippet
    ? await scriptHash(posthogSnippet)
    : undefined
