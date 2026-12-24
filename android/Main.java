package family.safecircle.companion;
import android.app.*;
import android.os.*;
import android.content.*;
import android.widget.*;
import android.graphics.Color;
import android.text.InputType;
import android.view.*;
public class Main extends Activity {
 LinearLayout page;
 TextView status;
 EditText code, radius;
 Handler h = new Handler(Looper.getMainLooper());
 Runnable update = new Runnable(){public void run(){status.setText(Walk.state); h.postDelayed(this,1500);}};
 TextView label(String s,int size){
  TextView t=new TextView(this); t.setText(s);t.setTextSize(size);t.setTextColor(Color.rgb(24,42,77)); t.setPadding(0,22,0,22);page.addView(t);return t;
 }
 void button(String text,int color,View.OnClickListener fn){
  Button b=new Button(this);b.setText(text);b.setTextSize(17);b.setAllCaps(false);b.setTextColor(Color.WHITE);b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(color));b.setOnClickListener(fn);page.addView(b);
 }
 protected void onCreate(Bundle b){
  super.onCreate(b);
  ScrollView scroll=new ScrollView(this);page=new LinearLayout(this);page.setOrientation(LinearLayout.VERTICAL);
  page.setPadding(52,112,52,110);scroll.addView(page);setContentView(scroll);
  label("SafeCircle Walk",30);
  label("Android pilot • Keep the service running. For emergencies call local services directly.",16);
  status=label(Walk.state,19);
  button("Open family dashboard",0xff273c68,v->startActivity(new Intent(Intent.ACTION_VIEW,android.net.Uri.parse(Walk.SITE))));
  label("In the dashboard, open Privacy → Safety controls → Pair Android. Use an active mode without encryption. Paste your 8-hour token here.",16);
  code=new EditText(this);code.setHint("Private pairing token");code.setSingleLine();code.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);code.setSaveEnabled(false);page.addView(code);
  label("Your first reliable GPS fix becomes the center of one temporary zone. Radius in meters (100–10,000)",16);
  radius=new EditText(this);radius.setText("300");radius.setInputType(InputType.TYPE_CLASS_NUMBER);page.addView(radius);
  label("Starting shares crossings, battery and updates with your circle. Journey shares precise points with selected recipients. Approximate shares rounded points. Other modes send no coordinates. Stop here or from the notification.",16);
  button("Start monitoring",0xff4058e6,v->start());
  button("Stop monitoring",0xff273c68,v->stopService(new Intent(this,Walk.class)));
  button("Request help",0xffc52e40,v->{
   if(!Walk.active){message("Start monitoring first or use the dashboard");return;}
   new AlertDialog.Builder(this).setMessage("Send SOS to the paired circle? This does not call emergency services.").setPositiveButton("Send SOS",(d,n)->{if(Walk.active)startService(new Intent(this,Walk.class).setAction("SOS"));}).setNegativeButton("Cancel",null).show();
  });
 }
 void message(String t){Toast.makeText(this,t,Toast.LENGTH_LONG).show();}
 void start(){
  if(Walk.active){message("Stop the current session first");return;}
  String token=code.getText().toString().trim(); int meters=0;
  try{meters=Integer.parseInt(radius.getText().toString());}catch(Exception ignored){}
  if(!token.matches("[a-f0-9-]{36}\\.[a-f0-9]{64}\\.[a-f0-9-]{36}")||meters<100||meters>10000){message("Check pairing token and radius");return;}
  String[] permissions=Build.VERSION.SDK_INT>=33?new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION","android.permission.POST_NOTIFICATIONS"}:new String[]{"android.permission.ACCESS_FINE_LOCATION","android.permission.ACCESS_COARSE_LOCATION"};
  for(String p:permissions)if(checkSelfPermission(p)!=0){message("Allow precise location and notifications, then tap Start again.");requestPermissions(permissions,1);return;}
  code.setText(""); startForegroundService(new Intent(this,Walk.class).putExtra("key",token).putExtra("radius",meters));
 }
 protected void onResume(){super.onResume();h.post(update);}
 protected void onPause(){h.removeCallbacks(update);super.onPause();}
}
