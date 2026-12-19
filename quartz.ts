import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import SimpleComments from "./quartz/components/SimpleComments"

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout({
  byPageType: {
    content: {
      afterBody: [
        SimpleComments({
          apiUrl: "https://quartz-comments.harvest-tides.workers.dev",
        }),
      ],
    },
  },
})