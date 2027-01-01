import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import '@fontsource-variable/instrument-sans/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './custom.css'
import AgeList from './AgeList.vue'
import Landing from './Landing.vue'
import DomainRecord from './DomainRecord.vue'
import ExpiryChecker from './ExpiryChecker.vue'
import ExpiryList from './ExpiryList.vue'
import StatusDecoder from './StatusDecoder.vue'
import RedactedFields from './RedactedFields.vue'
import RdapServerFinder from './RdapServerFinder.vue'
import MongoCompose from './MongoCompose.vue'
import MonitorScript from './MonitorScript.vue'
import RdapCode from './RdapCode.vue'
import SlackMessage from './SlackMessage.vue'
import TransferCheck from './TransferCheck.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('AgeList', AgeList)
    app.component('Landing', Landing)
    app.component('DomainRecord', DomainRecord)
    app.component('ExpiryChecker', ExpiryChecker)
    app.component('ExpiryList', ExpiryList)
    app.component('StatusDecoder', StatusDecoder)
    app.component('RedactedFields', RedactedFields)
    app.component('RdapServerFinder', RdapServerFinder)
    app.component('MongoCompose', MongoCompose)
    app.component('MonitorScript', MonitorScript)
    app.component('RdapCode', RdapCode)
    app.component('SlackMessage', SlackMessage)
    app.component('TransferCheck', TransferCheck)
  },
} satisfies Theme
