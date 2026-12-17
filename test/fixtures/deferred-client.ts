import '@getcortexlabs/mavis-web/base.css'
import { fixture } from './deferred-motion'
const controller = fixture()
Object.assign(window, { fixture: controller })
controller.app.mount('#app')
