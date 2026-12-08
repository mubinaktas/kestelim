import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppConfigDto, AppConfigQueryDto } from './app-config.dto';
import { AppConfigService, AppConfigView } from './app-config.service';

/** Short cache: maintenance mode must reach clients within about a minute. */
const APP_CONFIG_CACHE = 'public, max-age=60';

@ApiTags('app-config')
@Controller('app-config')
export class AppConfigController {
  constructor(private readonly service: AppConfigService) {}

  @Get()
  @Header('Cache-Control', APP_CONFIG_CACHE)
  @ApiOperation({ summary: 'Asgari/güncel sürüm, bakım modu ve özellik bayrakları (uygulama açılışında)' })
  @ApiOkResponse({ type: AppConfigDto })
  get(@Query() q: AppConfigQueryDto): Promise<AppConfigView> {
    return this.service.get(q.platform && q.version ? { platform: q.platform, version: q.version } : undefined);
  }
}
