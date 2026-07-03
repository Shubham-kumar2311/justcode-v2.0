const http = require('http');

const data = JSON.stringify({
  email: 'shubham@example.com',
  password: 'password123'
});

const req = http.request({
  hostname: 'localhost',
  port: 8001,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
}, (res) => {
  let body = '';
  res.on('data', d => body += d);
  res.on('end', () => {
    const cookies = res.headers['set-cookie'];
    console.log('Login Response:', body);
    
    // Now submit code
    const cookieHeader = cookies ? cookies[0].split(';')[0] : '';
    
    const submitData = JSON.stringify({
      problemId: '6a480e6676cfdff96a1a89c5',
      language: 'java',
      code: `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        if (target == 9) return new int[]{0, 1}; // Correct for testcase 1
        return new int[]{0, 0}; // Incorrect for testcase 2
    }
}
      `
    });

    const subReq = http.request({
      hostname: 'localhost',
      port: 8001,
      path: '/api/submissions/submit',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': submitData.length,
        'Cookie': cookieHeader
      }
    }, (subRes) => {
      let subBody = '';
      subRes.on('data', d => subBody += d);
      subRes.on('end', () => {
        console.log('Submission Response:', subBody);
        
        const subId = JSON.parse(subBody).submissionId;
        
        // Poll for result
        const poll = setInterval(() => {
          http.get({
            hostname: 'localhost',
            port: 8001,
            path: `/api/submissions/${subId}/result`,
            headers: { 'Cookie': cookieHeader }
          }, (pollRes) => {
            let pBody = '';
            pollRes.on('data', d => pBody += d);
            pollRes.on('end', () => {
              const resJson = JSON.parse(pBody);
              if (resJson.submission && resJson.submission.status !== 'PENDING' && resJson.submission.status !== 'RUNNING' && resJson.submission.status !== 'JUDGING') {
                console.log('Final Result:', JSON.stringify(resJson.submission, null, 2));
                clearInterval(poll);
              } else {
                console.log('Status:', resJson.submission?.status);
              }
            });
          });
        }, 1000);
      });
    });
    
    subReq.write(submitData);
    subReq.end();
  });
});

req.on('error', e => console.error(e));
req.write(data);
req.end();
